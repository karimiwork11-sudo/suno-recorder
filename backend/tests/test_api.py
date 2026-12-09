from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    response = client.get('/health')
    assert response.status_code == 200
    assert isinstance(response.json()['ffmpeg_available'], bool)


def test_missing_ffmpeg(monkeypatch):
    monkeypatch.setattr('app.main.shutil.which', lambda _: None)
    response = client.post('/api/convert', files={'audio': ('a.webm', b'bad')})
    assert response.status_code == 503


def test_invalid_audio(monkeypatch):
    import subprocess
    monkeypatch.setattr('app.main.shutil.which', lambda _: 'ffmpeg')
    def fail(*args, **kwargs):
        raise subprocess.CalledProcessError(1, args[0])
    monkeypatch.setattr('app.main.subprocess.run', fail)
    response = client.post('/api/convert', files={'audio': ('a.webm', b'bad')})
    assert response.status_code == 422


def test_empty_upload(monkeypatch):
    monkeypatch.setattr('app.main.shutil.which', lambda _: 'ffmpeg')
    response = client.post('/api/convert', files={'audio': ('a.webm', b'')})
    assert response.status_code == 400


def test_size_limit(monkeypatch):
    monkeypatch.setattr('app.main.shutil.which', lambda _: 'ffmpeg')
    monkeypatch.setattr('app.main.MAX_BYTES', 2)
    response = client.post('/api/convert', files={'audio': ('a.webm', b'123')})
    assert response.status_code == 413


def test_timeout(monkeypatch):
    import subprocess
    monkeypatch.setattr('app.main.shutil.which', lambda _: 'ffmpeg')
    def timeout(*args, **kwargs):
        raise subprocess.TimeoutExpired(args[0], 180)
    monkeypatch.setattr('app.main.subprocess.run', timeout)
    response = client.post('/api/convert', files={'audio': ('a.webm', b'audio')})
    assert response.status_code == 504


def test_missing_field():
    assert client.post('/api/convert').status_code == 422


def test_real_conversion(tmp_path):
    import shutil
    import subprocess
    import pytest
    ffmpeg = shutil.which('ffmpeg')
    if not ffmpeg:
        pytest.skip('FFmpeg is not installed')
    source = tmp_path / 'tone.webm'
    subprocess.run([ffmpeg, '-v', 'error', '-f', 'lavfi', '-i',
                    'sine=frequency=440:duration=0.2', '-c:a', 'libopus',
                    str(source)], check=True)
    with source.open('rb') as audio:
        response = client.post('/api/convert', files={'audio': ('tone.webm', audio)})
    assert response.status_code == 200
    assert response.headers['content-type'] == 'audio/mpeg'
    target = tmp_path / 'result.mp3'
    target.write_bytes(response.content)
    subprocess.run([ffmpeg, '-v', 'error', '-i', str(target), '-f', 'null', '-'], check=True)


def test_unsupported_format():
    response = client.post('/api/convert?output_format=exe', files={'audio': ('a.webm', b'x')})
    assert response.status_code == 422


def test_wav_profile(monkeypatch):
    from pathlib import Path
    monkeypatch.setattr('app.main.shutil.which', lambda _: 'ffmpeg')
    def run(command, **kwargs):
        assert 'pcm_s16le' in command
        assert 'libmp3lame' not in command
        Path(command[-1]).write_bytes(b'RIFF-test')
    monkeypatch.setattr('app.main.subprocess.run', run)
    response = client.post('/api/convert?output_format=wav', files={'audio': ('a.webm', b'audio')})
    assert response.status_code == 200
    assert response.headers['content-type'] == 'audio/wav'
    assert response.content == b'RIFF-test'
