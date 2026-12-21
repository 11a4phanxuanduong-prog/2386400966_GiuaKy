from pydantic_settings import BaseSettings, SettingsConfigDict

TAG_PREFIX = "2386400966"  # MSSV: moi the Word co dang [2386400966_TAG]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    API_V1_STR: str = "/api/v1"
    PROJECT_NAME: str = "TOEIC Reading"
    DATABASE_URL: str = (
        "mssql+pyodbc://@localhost/ToeicReading"
        "?driver=ODBC+Driver+17+for+SQL+Server"
        "&trusted_connection=yes&TrustServerCertificate=yes"
    )
    MAX_UPLOAD_MB: int = 15
    SCORE_PER_CORRECT: int = 5
    MAX_SCORE: int = 495  # TOEIC Reading toi da 495


settings = Settings()
