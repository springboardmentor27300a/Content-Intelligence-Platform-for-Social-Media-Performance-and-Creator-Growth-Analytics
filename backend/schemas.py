
from pydantic import BaseModel, Field
from typing import Literal


# Registration request
class UserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=150)
    password: str = Field(min_length=8)
    role: Literal["creator", "agency", "marketing_team", "administrator"]


# Login request
class UserLogin(BaseModel):
    email: str
    password: str


# User information returned by the API
class UserResponse(BaseModel):
    user_id: int
    full_name: str
    email: str
    role: str

    class Config:
        from_attributes = True


# JWT token response
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
