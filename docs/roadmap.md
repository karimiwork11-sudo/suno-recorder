# Evolution roadmap

## Delivered: output profiles and service discovery

The API validates an explicit mp3/wav output format. Codec definitions live in app/profiles.py; runtime configuration lives in app/config.py. The popup checks loopback service availability and FFmpeg independently of recording. WebM export remains available offline. WAV is uncompressed PCM, not restored source audio.

## Next: reliable recording lifecycle

Persist completed recordings in IndexedDB; introduce explicit idle/recording/finalizing/converting/ready/error states, cancellation and an integration test covering popup closure. Acceptance: closing and reopening a popup never loses a completed recording.

## Next: audio workspace

Preview, editable recording names, silence trimming and loudness normalization. Keep original recordings immutable and store derivative settings separately. Acceptance: processing can be undone by returning to the original.

## Next: local library

SQLite metadata with recording UUIDs, capture date, duration, output profiles and tags. Audio files remain on disk. Add pagination and explicit deletion; do not introduce a remote account requirement.

## Next: production-grade local service

Local pairing token, bounded concurrency, ingress upload limit, structured logs with correlation IDs and reproducible dependency locks. Add asynchronous jobs only when conversion duration and cancellation requirements justify their complexity.

## Deliberate constraints

Do not add Redis, microservices or cloud storage before there is a measured need. Keep browser capture in the extension and audio processing in Python. Local integration and real-browser tests remain required before release claims.
