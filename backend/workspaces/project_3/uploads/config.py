import os

class Settings:

    DATABASE_URL = os.getenv(
        "DATABASE_URL",
        "postgresql://postgres:postgres123@localhost:5432/coderakshak"
    )

    UPLOAD_DIR = "uploads"
    REPO_DIR = "repositories"

settings = Settings()