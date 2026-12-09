from dataclasses import dataclass
from typing import Literal

OutputFormat = Literal['mp3', 'wav']


@dataclass(frozen=True)
class AudioProfile:
    codec_args: tuple[str, ...]
    media_type: str


PROFILES = {
    'mp3': AudioProfile(('-c:a', 'libmp3lame', '-b:a', '192k'), 'audio/mpeg'),
    'wav': AudioProfile(('-c:a', 'pcm_s16le'), 'audio/wav'),
}
