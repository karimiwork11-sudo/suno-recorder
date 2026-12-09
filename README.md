# Suno Recorder

**Local-first audio capture with a Python conversion backend.** A Chrome Manifest V3 extension records audio from a user-selected Suno tab; a local FastAPI service converts the recording to MP3 using FFmpeg.

## Engineering highlights

- FastAPI REST API with generated OpenAPI documentation.
- Incremental upload reads, a 100 MiB application-level limit, and a conversion timeout.
- FFmpeg invoked with an argument list, without shell interpolation.
- Temporary files removed after response delivery or conversion failure.
- Browser recording runs in an offscreen document, independently of popup lifetime.
- Unit tests for failure paths and an FFmpeg integration test; GitHub Actions for Python 3.10/3.12 and JavaScript syntax checks.

## Architecture

```mermaid
flowchart LR
    Tab[Suno tab] -->|tabCapture| Extension[Chrome extension]
    Extension -->|Local WebM download| Disk[User files]
    Extension -->|Multipart upload / loopback| API[FastAPI]
    API --> FFmpeg
    FFmpeg -->|MP3 response| Extension
```

The extension handles capture and user interaction. Python handles conversion, validation, temporary storage, and the HTTP contract. No remote Suno API or account credentials are used.

## Quick start · Windows PowerShell

Prerequisites: Python 3.10+, Chrome 116+, and FFmpeg on PATH for MP3 conversion.

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r backend/requirements.txt
.\.venv\Scripts\python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8765
```

Open http://127.0.0.1:8765/docs for interactive API documentation.

1. Open `chrome://extensions`, enable **Developer mode**, and use **Load unpacked** to select `extension/`.
2. Pin the extension and open a Suno tab. Position the song at the beginning.
3. Start recording from the extension, then play the song.
4. Stop recording and save WebM, or choose MP3 while the Python service is running.

The extension retains recordings in memory: save before closing Chrome. Reload the extension after code changes, never during a recording.

## API

| Method | Route | Result |
| --- | --- | --- |
| GET | `/health` | Service status and FFmpeg availability |
| POST | `/api/convert` | Multipart field `audio`; returns MP3 |

Conversion errors: `400` empty file, `413` application size limit, `422` invalid media, `503` missing FFmpeg, `504` conversion timeout. FastAPI also returns `422` for a missing upload field.

```powershell
curl.exe -F "audio=@recording.webm" http://127.0.0.1:8765/api/convert --output recording.mp3
```

## Development

```powershell
.\.venv\Scripts\python -m pip install -r backend/requirements-dev.txt
.\.venv\Scripts\python -m pytest -v
```

Real conversion tests skip locally when FFmpeg is unavailable; CI installs it. See [architecture and trade-offs](docs/architecture.md) and [contribution guide](CONTRIBUTING.md).

## Scope and limitations

This is a local desktop companion, not a production multi-tenant conversion server. Bind only to `127.0.0.1`. It has no authentication, durable job queue, rate limiting, or persistent audio library. The upload limit is applied after multipart parsing, so it is not an ingress protection mechanism. Public hosting requires a separate security and resource-control design.

Recording captures all audio played in the selected tab. MP3 transcoding does not restore source quality. This project records playback rather than downloading original Suno files and is not affiliated with Suno.

## Project layout

```text
backend/app/main.py         API and conversion lifecycle
backend/tests/              Unit and integration tests
extension/                  Manifest V3 extension and Persian UI
.github/workflows/ci.yml    Continuous integration
```

## Output profiles and backend status

The popup can check the local Python service and FFmpeg availability. Select MP3 or WAV before conversion. The API accepts output_format=mp3 (default) or output_format=wav. Runtime timeout: SUNO_CONVERSION_TIMEOUT (seconds, default 180). See docs/roadmap.md for the staged system design.


## Selected-tab isolation (v1.4)

Capture is bound to the tab ID selected when Start is clicked, not whichever tab is focused later. The popup shows the locked source title. Ordinary HTTP/HTTPS sites are accepted; browser internal pages are rejected. Chrome or protected media may still restrict capture. Only the tab stream is requested: no microphone or desktop audio. DSP echo cancellation, automatic gain and noise suppression are disabled to avoid altering music. This does not remove noise already present in the source; all audio within the chosen tab is included.

Manual isolation check: play different audio in two tabs, start on A, switch to B, reopen the popup and verify A remains the source. Save and listen: B and microphone sounds should be absent. Close A during recording and verify finalization without changing sources. This real-browser check has not yet been executed.
