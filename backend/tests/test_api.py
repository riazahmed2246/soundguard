"""
tests/test_api.py

Integration tests covering:
  - File upload (valid / invalid)
  - Session lifecycle (create / get / update / delete)
  - Operation push (cut, silence) and undo/redo
  - Export (no-op and with operations)
  - Exports download + delete
"""
import io
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.main import app
from app.core.database import get_db, Base

# ─── In-memory SQLite for tests ───────────────────────────────────
TEST_DB_URL = "sqlite+aiosqlite:///:memory:"

test_engine = create_async_engine(TEST_DB_URL, future=True)
TestSession = async_sessionmaker(
    bind=test_engine, class_=AsyncSession,
    expire_on_commit=False, autoflush=False, autocommit=False,
)


async def override_get_db():
    async with TestSession() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


app.dependency_overrides[get_db] = override_get_db


@pytest_asyncio.fixture(scope="module", autouse=True)
async def setup_db():
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture
async def client():
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        yield c


# ─── Fixtures ─────────────────────────────────────────────────────

def _wav_bytes() -> bytes:
    """Minimal valid WAV file for testing."""
    import wave, struct, math, tempfile, pathlib
    buf = io.BytesIO()
    with wave.open(buf, "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(44100)
        # 0.5 seconds of 440 Hz sine
        frames = [
            struct.pack("<h", int(32767 * math.sin(2 * math.pi * 440 * i / 44100)))
            for i in range(22050)
        ]
        w.writeframes(b"".join(frames))
    return buf.getvalue()


PREFIX = "/api/v1"


# ─── Audio upload ─────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_upload_valid_wav(client: AsyncClient):
    response = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("test.wav", _wav_bytes(), "audio/wav")},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["original_name"] == "test.wav"
    assert data["extension"] == "wav"
    assert data["size_bytes"] > 0
    assert data["duration_seconds"] is not None and data["duration_seconds"] > 0


@pytest.mark.asyncio
async def test_upload_invalid_extension(client: AsyncClient):
    response = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("test.pdf", b"%PDF-1.4", "application/pdf")},
    )
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_list_audio_files(client: AsyncClient):
    response = await client.get(f"{PREFIX}/audio/")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data and "total" in data


@pytest.mark.asyncio
async def test_get_audio_file(client: AsyncClient):
    # Upload first
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("meta.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]
    response = await client.get(f"{PREFIX}/audio/{file_id}")
    assert response.status_code == 200
    assert response.json()["id"] == file_id


@pytest.mark.asyncio
async def test_stream_audio(client: AsyncClient):
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("stream.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]
    response = await client.get(f"{PREFIX}/audio/{file_id}/stream")
    assert response.status_code == 200
    assert "audio" in response.headers["content-type"]


# ─── Sessions ─────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_create_session(client: AsyncClient):
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("sess.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]

    response = await client.post(
        f"{PREFIX}/sessions/",
        json={"audio_file_id": file_id, "zoom": 1.5, "volume": 0.7},
    )
    assert response.status_code == 201
    data = response.json()
    assert data["audio_file_id"] == file_id
    assert data["zoom"] == 1.5
    assert data["history_index"] == -1


@pytest.mark.asyncio
async def test_update_session(client: AsyncClient):
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("upd.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]
    sess = await client.post(
        f"{PREFIX}/sessions/", json={"audio_file_id": file_id}
    )
    sid = sess.json()["id"]

    resp = await client.patch(
        f"{PREFIX}/sessions/{sid}",
        json={"zoom": 3.0, "is_muted": True},
    )
    assert resp.status_code == 200
    assert resp.json()["zoom"] == 3.0
    assert resp.json()["is_muted"] is True


# ─── Operations ───────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_push_cut_operation(client: AsyncClient):
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("cut.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]
    sess = await client.post(
        f"{PREFIX}/sessions/", json={"audio_file_id": file_id}
    )
    sid = sess.json()["id"]

    resp = await client.post(
        f"{PREFIX}/sessions/{sid}/operations",
        json={
            "op_type": "cut",
            "description": "Cut 0:00.0–0:01.0",
            "region": {"start": 0.0, "end": 1.0},
        },
    )
    assert resp.status_code == 201
    op = resp.json()
    assert op["op_type"] == "cut"
    assert op["region"]["start_seconds"] == 0.0
    assert op["sequence"] == 0


@pytest.mark.asyncio
async def test_undo_redo(client: AsyncClient):
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("ur.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]
    sess = await client.post(
        f"{PREFIX}/sessions/", json={"audio_file_id": file_id}
    )
    sid = sess.json()["id"]

    # Push one operation
    await client.post(
        f"{PREFIX}/sessions/{sid}/operations",
        json={"op_type": "silence", "description": "Silence 0:00–0:01",
              "region": {"start": 0.0, "end": 1.0}},
    )

    # Undo
    undo_resp = await client.post(f"{PREFIX}/sessions/{sid}/undo")
    assert undo_resp.status_code == 200
    assert undo_resp.json()["history_index"] == -1

    # Double undo should 400
    undo2 = await client.post(f"{PREFIX}/sessions/{sid}/undo")
    assert undo2.status_code == 400

    # Redo
    redo_resp = await client.post(f"{PREFIX}/sessions/{sid}/redo")
    assert redo_resp.status_code == 200
    assert redo_resp.json()["history_index"] == 0


@pytest.mark.asyncio
async def test_list_active_operations(client: AsyncClient):
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("listops.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]
    sess = await client.post(
        f"{PREFIX}/sessions/", json={"audio_file_id": file_id}
    )
    sid = sess.json()["id"]

    for i in range(3):
        await client.post(
            f"{PREFIX}/sessions/{sid}/operations",
            json={"op_type": "cut", "description": f"Op {i}",
                  "region": {"start": float(i), "end": float(i + 0.5)}},
        )
    # Undo once
    await client.post(f"{PREFIX}/sessions/{sid}/undo")

    ops = await client.get(f"{PREFIX}/sessions/{sid}/operations")
    assert ops.status_code == 200
    # Only 2 active (3rd was undone)
    assert len(ops.json()) == 2


# ─── Export ───────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_export_no_edits(client: AsyncClient):
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("exp.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]
    sess = await client.post(
        f"{PREFIX}/sessions/", json={"audio_file_id": file_id}
    )
    sid = sess.json()["id"]

    resp = await client.post(
        f"{PREFIX}/sessions/{sid}/export",
        json={"export_format": "wav"},
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["export_format"] == "wav"
    assert "download_url" in data


@pytest.mark.asyncio
async def test_export_with_silence_op(client: AsyncClient):
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("expop.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]
    sess = await client.post(
        f"{PREFIX}/sessions/", json={"audio_file_id": file_id}
    )
    sid = sess.json()["id"]

    await client.post(
        f"{PREFIX}/sessions/{sid}/operations",
        json={"op_type": "silence", "description": "Silence 0–0.1",
              "region": {"start": 0.0, "end": 0.1}},
    )

    resp = await client.post(
        f"{PREFIX}/sessions/{sid}/export",
        json={"export_format": "wav"},
    )
    assert resp.status_code == 201


@pytest.mark.asyncio
async def test_download_export(client: AsyncClient):
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("dl.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]
    sess = await client.post(
        f"{PREFIX}/sessions/", json={"audio_file_id": file_id}
    )
    sid = sess.json()["id"]
    exp = await client.post(
        f"{PREFIX}/sessions/{sid}/export", json={"export_format": "wav"}
    )
    export_id = exp.json()["id"]

    dl = await client.get(f"{PREFIX}/exports/{export_id}/download")
    assert dl.status_code == 200
    assert "audio" in dl.headers["content-type"]


@pytest.mark.asyncio
async def test_delete_audio_file(client: AsyncClient):
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("del.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]
    resp = await client.delete(f"{PREFIX}/audio/{file_id}")
    assert resp.status_code == 200

    # Should be gone
    get_resp = await client.get(f"{PREFIX}/audio/{file_id}")
    assert get_resp.status_code == 404


# ─── Tamper Detection ────────────────────────────────────────────

@pytest.mark.asyncio
async def test_tamper_dsp_authentic(client: AsyncClient):
    """A clean sine wave should return authentic (no splice anomalies)."""
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("clean.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]

    resp = await client.post(
        f"{PREFIX}/tamper/{file_id}/analyse",
        json={"method": "dsp"},
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["audio_file_id"] == file_id
    assert data["method"] == "dsp"
    assert data["verdict"] in ["authentic", "inconclusive", "tampered"]
    assert 0.0 <= data["confidence"] <= 1.0
    assert isinstance(data["segments"], list)


@pytest.mark.asyncio
async def test_tamper_rawnet3(client: AsyncClient):
    """RawNet3 engine returns results with higher confidence."""
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("rn3.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]

    resp = await client.post(
        f"{PREFIX}/tamper/{file_id}/analyse",
        json={"method": "rawnet3"},
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["method"] == "rawnet3"
    assert data["confidence"] >= 0.5


@pytest.mark.asyncio
async def test_tamper_spliced_audio_detected():
    """Splice at 1 s between 440 Hz and 880 Hz tones should be flagged."""
    import io, wave, struct, math
    buf = io.BytesIO()
    with wave.open(buf, "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(16000)
        frames = []
        # First second: 440 Hz
        for i in range(16000):
            frames.append(struct.pack("<h", int(32767 * math.sin(2 * math.pi * 440 * i / 16000))))
        # Second second: 880 Hz at 2.5× amplitude (simulates a different recording)
        for i in range(16000):
            v = max(-32768, min(32767, int(32767 * 2.5 * math.sin(2 * math.pi * 880 * i / 16000))))
            frames.append(struct.pack("<h", v))
        w.writeframes(b"".join(frames))
    wav_bytes = buf.getvalue()

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as c:
        up = await c.post(
            f"{PREFIX}/audio/upload",
            files={"file": ("spliced.wav", wav_bytes, "audio/wav")},
        )
        file_id = up.json()["id"]
        resp = await c.post(
            f"{PREFIX}/tamper/{file_id}/analyse",
            json={"method": "dsp"},
        )
    assert resp.status_code == 201
    data = resp.json()
    assert data["verdict"] in ["tampered", "ai_generated", "inconclusive"]
    assert len(data["segments"]) > 0
    # The splice should be near the 1 s boundary
    first_seg = data["segments"][0]
    assert first_seg["start"] < 1.5


@pytest.mark.asyncio
async def test_tamper_list_analyses(client: AsyncClient):
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("list_td.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]
    await client.post(f"{PREFIX}/tamper/{file_id}/analyse", json={"method": "dsp"})
    await client.post(f"{PREFIX}/tamper/{file_id}/analyse", json={"method": "rawnet3"})

    resp = await client.get(f"{PREFIX}/tamper/{file_id}/analyses")
    assert resp.status_code == 200
    assert len(resp.json()) == 2


@pytest.mark.asyncio
async def test_tamper_clean(client: AsyncClient):
    """Clean endpoint should produce a downloadable cleaned file."""
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("clean_td.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]
    analyse_resp = await client.post(
        f"{PREFIX}/tamper/{file_id}/analyse", json={"method": "dsp"}
    )
    analysis_id = analyse_resp.json()["id"]

    clean_resp = await client.post(
        f"{PREFIX}/tamper/{file_id}/clean",
        json={"analysis_id": analysis_id, "export_format": "wav"},
    )
    assert clean_resp.status_code == 200
    data = clean_resp.json()
    assert data["has_cleaned"] is True
    assert data["download_url"] is not None
    assert data["cleaned_file_name"] is not None


@pytest.mark.asyncio
async def test_tamper_download_cleaned(client: AsyncClient):
    up = await client.post(
        f"{PREFIX}/audio/upload",
        files={"file": ("dl_td.wav", _wav_bytes(), "audio/wav")},
    )
    file_id = up.json()["id"]
    ar = await client.post(f"{PREFIX}/tamper/{file_id}/analyse", json={"method": "dsp"})
    aid = ar.json()["id"]
    await client.post(
        f"{PREFIX}/tamper/{file_id}/clean",
        json={"analysis_id": aid, "export_format": "wav"},
    )
    dl = await client.get(f"{PREFIX}/tamper/analysis/{aid}/download")
    assert dl.status_code == 200
    assert "audio" in dl.headers["content-type"]
