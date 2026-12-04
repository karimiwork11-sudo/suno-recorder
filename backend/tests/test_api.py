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
