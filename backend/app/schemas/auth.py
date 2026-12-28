from typing import Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict

class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6, description="Password with minimum 6 characters")
    full_name: str = Field(..., min_length=2)
    role: str = Field(..., description="Role: 'Creator', 'Agency', 'Marketing Team', 'Administrator'")
    handle: Optional[str] = None
    niche: Optional[str] = None
    agency_name: Optional[str] = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class CreatorProfileSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    handle: Optional[str] = None
    bio: Optional[str] = None
    niche: Optional[str] = None
    primary_platform: Optional[str] = None
    target_monthly_revenue: Optional[float] = 0.00
    website_url: Optional[str] = None

class AgencyProfileSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    agency_name: str
    company_registration: Optional[str] = None
    managed_creators_count: Optional[int] = 0
    contact_phone: Optional[str] = None

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: str
    full_name: str
    role_name: str
    is_active: bool
    is_verified: bool
    creator_profile: Optional[CreatorProfileSchema] = None
    agency_profile: Optional[AgencyProfileSchema] = None

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserResponse


class RefreshTokenRequest(BaseModel):
    refresh_token: str

class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    handle: Optional[str] = None
    bio: Optional[str] = None
    niche: Optional[str] = None
    primary_platform: Optional[str] = None
    target_monthly_revenue: Optional[float] = None
    website_url: Optional[str] = None
    agency_name: Optional[str] = None
    contact_phone: Optional[str] = None
