from pathlib import Path
import shutil
import subprocess
import tempfile

from fastapi import FastAPI, File, HTTPException, UploadFile, Query
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask

from app.config import settings
from app.profiles import OutputFormat, PROFILES

app = FastAPI(title="Suno Recorder API", version="0.1.0")
MAX_BYTES = settings.max_upload_bytes


@app.get("/health")
def health():
    return {"status": "ok", "ffmpeg_available": shutil.which("ffmpeg") is not None}


@app.post("/api/convert")
def convert(audio: UploadFile = File(...), output_format: OutputFormat = Query("mp3")):
    """Convert a bounded local recording to MP3; remove temporary files after delivery."""
    profile = PROFILES[output_format]
    executable = shutil.which("ffmpeg")
    if not executable:
        raise HTTPException(503, "FFmpeg is not installed or is not on PATH")
    folder = Path(tempfile.mkdtemp(prefix="suno-recorder-"))
    source, target = folder / "input.webm", folder / f"recording.{output_format}"
    try:
        size = 0
        with source.open("wb") as handle:
            while chunk := audio.file.read(1024 * 1024):
                size += len(chunk)
                if size > MAX_BYTES:
                    raise HTTPException(413, "Maximum recording size is 100 MB")
                handle.write(chunk)
        if not size:
            raise HTTPException(400, "Empty recording")
        try:
            subprocess.run(
                [executable, "-nostdin", "-v", "error", "-protocol_whitelist", "file,pipe",
                 "-i", str(source), "-map", "0:a:0", "-vn", *profile.codec_args, "-y", str(target)],
                check=True, capture_output=True, timeout=settings.conversion_timeout,
            )
        except subprocess.TimeoutExpired:
            raise HTTPException(504, "Audio conversion timed out") from None
        except subprocess.CalledProcessError:
            raise HTTPException(422, "Invalid or unsupported audio recording") from None
        return FileResponse(target, media_type=profile.media_type, filename=f"suno-recording.{output_format}",
                            background=BackgroundTask(shutil.rmtree, folder, ignore_errors=True))
    except Exception:
        shutil.rmtree(folder, ignore_errors=True)
        raise
    finally:
        audio.file.close()

