from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    comfy_url: str
    output_dir: str = "outputs"
    cors_origins: str = "http://localhost:3000,http://10.28.81.223:3000"

    model_config = SettingsConfigDict(env_file=".env")

settings = Settings()