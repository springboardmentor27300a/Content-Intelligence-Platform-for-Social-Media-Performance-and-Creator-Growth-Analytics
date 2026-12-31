from pydantic import BaseModel, Field, ConfigDict


class ProfileUpdate(BaseModel):
    display_name: str = Field(default="", max_length=120)
    niche: str = Field(default="", max_length=100)
    platform: str = Field(default="", max_length=80)


class ProfileResponse(ProfileUpdate):
    id: int
    user_id: int

    model_config = ConfigDict(from_attributes=True)
