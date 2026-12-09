from dataclasses import dataclass
import os


@dataclass(frozen=True)
class Settings:
    max_upload_bytes: int = 100 * 1024 * 1024
    conversion_timeout: int = int(os.getenv('SUNO_CONVERSION_TIMEOUT', '180'))


settings = Settings()
