from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    app_name: str = "CreatorIQ API"
    secret_key: str = "CHANGE_THIS_TO_A_LONG_RANDOM_SECRET"
    access_token_expire_minutes: int = 60
    database_url: str = "postgresql+psycopg://postgres:CHANGE_ME@localhost:5432/creatoriq"
    frontend_origin: str = "http://localhost:5173"
    youtube_api_key: str = ""
    # OAuth 2.0 access token with YouTube Analytics read scope. Refresh before expiry.
    youtube_analytics_access_token: str = ""
    youtube_oauth_client_id: str = ""
    youtube_oauth_client_secret: str = ""
    youtube_oauth_refresh_token: str = ""
    instagram_access_token: str = ""
    # Instagram Login (Unified Login) uses graph.instagram.com.
    # For Facebook Login/Page-linked Instagram accounts, set graph.facebook.com
    # and provide the Instagram professional account ID returned by the Page.
    instagram_api_host: str = "graph.instagram.com"
    facebook_access_token: str = ""
    x_bearer_token: str = ""
    linkedin_access_token: str = ""
    linkedin_api_version: str = "202601"
    meta_graph_api_version: str = "v27.0"

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
