# Architecture and decisions

## Why FastAPI?

A small request/response audio service benefits from typed HTTP contracts and generated API docs without requiring an ORM or an admin framework. A synchronous route is intentional: file I/O and FFmpeg are blocking, and FastAPI runs synchronous routes in its worker thread pool.

## Conversion lifecycle

Each request gets an isolated temporary directory. The upload is copied in chunks, then FFmpeg selects the first audio stream and emits a 192 kbps MP3. The response owns a background cleanup task; error paths remove the directory immediately. User filenames never become filesystem paths or command arguments.

## Browser boundary

The popup dispatches commands to a service worker. An offscreen document owns MediaRecorder and restores tab audio through AudioContext. Only the extension requests access to the loopback backend; broad website host permissions and server CORS wildcards are not needed.

## Known trade-offs

- Multipart parsing precedes the application's upload size check.
- Browser blobs and conversion responses are retained in memory.
- Conversion runs inline, with a 180-second subprocess deadline; no job persistence or progress endpoint.
- The service is loopback-only by deployment convention, not an authenticated public API.
- Popup layout and real Chrome capture still require manual verification.

## Next increments

1. Authenticated local pairing and stricter request-origin policy.
2. Bounded conversion concurrency and request-level ingress limits.
3. Capture lifecycle integration tests in a real Chrome session.
4. Optional silence trimming, explicit output settings, and conversion progress.
