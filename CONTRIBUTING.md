# Contributing

1. Create a focused branch.
2. Install backend development requirements and FFmpeg.
3. Run `python -m pytest -v` and `node --check` on modified JavaScript files.
4. For extension changes, load unpacked and manually verify recording, popup reopen, stop, WebM download, and MP3 conversion.
5. Keep audio files, credentials, virtual environments, and generated ZIPs out of commits.

Describe the problem, behavior change, tests run, and remaining limitations in each pull request. Never claim browser integration has passed based only on mocked API tests.
