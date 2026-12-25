from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "CreatorIQ API"
    database_url: str = "sqlite:///./creatoriq.db"
    secret_key: str = "replace-this-with-a-long-random-secret"
    access_token_expire_minutes: int = 60
    frontend_origin: str = "http://localhost:5173"
    # --- Milestone 4: deployment / operations ---
    app_env: str = "development"            # development | production
    cors_origins: str = ""                  # comma-separated; falls back to FRONTEND_ORIGIN
    seed_demo_data: bool = True             # create demo users/data on startup (set false in production)
    log_level: str = "INFO"
    bootstrap_admin_email: str = ""         # optional: create this Administrator at startup if missing
    bootstrap_admin_password: str = ""      # min 12 characters

    # --- Milestone 2: social media integration (all optional) ---
    # Leave tokens empty to run in demo mode. Tokens are read from the environment only
    # and are never stored in the database.
    force_demo_mode: bool = False
    social_http_timeout: int = 15
    youtube_api_key: str = ""
    instagram_access_token: str = ""
    facebook_access_token: str = ""
    tiktok_access_token: str = ""
    linkedin_access_token: str = ""
    linkedin_api_version: str = "202405"
    graph_api_version: str = "v19.0"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def allowed_origins(self) -> list[str]:
        raw = self.cors_origins or self.frontend_origin
        return [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    def validate_for_production(self) -> None:
        """Refuse to start in production with the placeholder secret or a weak one."""
        if self.is_production and (self.secret_key.startswith("replace-this") or len(self.secret_key) < 32):
            raise RuntimeError("SECRET_KEY must be set to a random value of at least 32 characters when APP_ENV=production")

    def platform_token(self, platform: str) -> str:
        return {
            "YouTube": self.youtube_api_key,
            "Instagram": self.instagram_access_token,
            "Facebook": self.facebook_access_token,
            "TikTok": self.tiktok_access_token,
            "LinkedIn": self.linkedin_access_token,
        }.get(platform, "")

    def live_available(self, platform: str) -> bool:
        return (not self.force_demo_mode) and bool(self.platform_token(platform).strip())

settings = Settings()
