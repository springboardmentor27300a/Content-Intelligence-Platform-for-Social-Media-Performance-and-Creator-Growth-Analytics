import re
import sqlite3
from typing import Optional, List
from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel
from app.schemas import (
    RegisterRequest,
    LoginRequest,
    UserRegister,
    UserLogin,
    RoleSwitchRequest,
    ProfileUpdateRequest,
)
from app.auth import (
    create_access_token,
    get_current_user,
    require_authenticated_user,
    require_role,
)
from app.user_db import (
    ALL_PLATFORMS,
    PLATFORM_PRICES,
    get_user_by_email,
    create_user,
    verify_user_password,
    row_to_public_user,
    update_user_role,
    update_user_access,
    update_user_profile,
    list_users,
    list_payment_requests,
    approve_payment_request,
    reject_payment_request,
)

# Project 1 root endpoints: /api/register, /api/login, /api/users
legacy_auth_router = APIRouter(tags=["Authentication (SQLite)"])

# Project 2 auth endpoints: /api/auth/*
router = APIRouter(prefix="/auth", tags=["User Management & RBAC"])

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _perform_register(
    name: str,
    email: str,
    password: str,
    role: str = "Creator",
    channel_name: Optional[str] = None,
    bio: Optional[str] = None,
):
    clean_name = name.strip()
    clean_email = email.strip().lower()

    if len(clean_name) < 2:
        raise HTTPException(status_code=400, detail="Please enter your full name.")

    if not EMAIL_REGEX.match(clean_email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")

    if len(password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters.")

    try:
        public_user = create_user(
            name=clean_name,
            email=clean_email,
            password=password,
            role=role,
            channel_name=channel_name,
            bio=bio,
        )
    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        )

    access_token = create_access_token(
        data={"sub": public_user["email"], "role": public_user["role"]}
    )
    return {
        "message": "Account created successfully!",
        "access_token": access_token,
        "token_type": "bearer",
        **public_user,
        "user": public_user,
    }


def _perform_login(email: str, password: str, selected_role: Optional[str] = None):
    clean_email = email.strip().lower()
    account = get_user_by_email(clean_email)

    if account is None or not verify_user_password(
        password, account["password_hash"], account["salt"]
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    public_user = row_to_public_user(account)

    if selected_role and public_user["role"] != selected_role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Role mismatch: This account is registered as '{public_user['role']}'. Please select '{public_user['role']}' to sign in.",
        )

    access_token = create_access_token(
        data={"sub": public_user["email"], "role": public_user["role"]}
    )
    return {
        "message": "Login successful!",
        "access_token": access_token,
        "token_type": "bearer",
        **public_user,
        "user": public_user,
    }


@legacy_auth_router.post("/register")
def legacy_register(user: RegisterRequest):
    return _perform_register(
        user.name,
        user.email,
        user.password,
        role=user.role.value,
        channel_name=user.channel_name,
    )


@legacy_auth_router.post("/login")
def legacy_login(user: LoginRequest):
    return _perform_login(
        user.email,
        user.password,
        selected_role=user.role.value if user.role else None,
    )


@legacy_auth_router.get("/users")
def legacy_get_users():
    return [
        {
            "id": u["id"],
            "name": u["name"],
            "email": u["email"],
            "role": u["role"],
            "channel_name": u["channel_name"],
        }
        for u in list_users()
    ]


@router.post("/register")
def register(user_data: UserRegister):
    display_name = user_data.name or user_data.username or ""
    return _perform_register(
        name=display_name,
        email=user_data.email,
        password=user_data.password,
        role=user_data.role.value,
        channel_name=user_data.channel_name,
        bio=user_data.bio,
    )


@router.post("/login")
def login(creds: UserLogin):
    return _perform_login(
        creds.email,
        creds.password,
        selected_role=creds.role.value if creds.role else None,
    )


@router.get("/me")
def get_profile(current_user: dict = Depends(get_current_user)):
    return current_user


@router.patch("/profile")
def update_profile(
    req: ProfileUpdateRequest,
    current_user: dict = Depends(require_authenticated_user),
):
    email = current_user.get("email", "")
    updated = update_user_profile(email, req.channel_name, req.bio)
    if updated is None:
        raise HTTPException(status_code=404, detail="User not found.")
    return {"user": updated, "message": "Profile updated successfully!"}


class AdminAccessUpdateRequest(BaseModel):
    unlocked_platforms: List[str]
    plan: Optional[str] = None
    monthly_spend: Optional[int] = None


@router.patch("/users/{email}/role")
def admin_update_user_role(
    email: str,
    req: RoleSwitchRequest,
    _admin: dict = Depends(require_role(["Administrator"])),
):
    """Strict RBAC: Only Administrators can update user roles in users.db."""
    updated = update_user_role(email, req.role.value)
    if updated is None:
        raise HTTPException(status_code=404, detail="User not found.")
    return {"user": updated, "message": f"Updated {email} role to {req.role.value}"}


@router.patch("/users/{email}/access")
def admin_update_user_access(
    email: str,
    req: AdminAccessUpdateRequest,
    _admin: dict = Depends(require_role(["Administrator"])),
):
    """Admin-only: Grant or revoke individual platform APIs and plans for any user."""
    updated = update_user_access(
        email,
        unlocked_platforms=req.unlocked_platforms,
        plan=req.plan,
        monthly_spend=req.monthly_spend,
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="User not found.")
    return {
        "user": updated,
        "message": f"Updated API access for {email}: {', '.join(updated['unlocked_platforms']) or 'None'}",
    }


@router.post("/users/{email}/close-plan")
def admin_close_user_plan(
    email: str,
    _admin: dict = Depends(require_role(["Administrator"])),
):
    """Admin-only: Close a user's active plan and revoke all unlocked APIs."""
    updated = update_user_access(
        email,
        unlocked_platforms=[],
        plan="No Active Plan",
        monthly_spend=0,
    )
    if updated is None:
        raise HTTPException(status_code=404, detail="User not found.")
    return {
        "user": updated,
        "message": f"Closed active plan for {updated['name']} ({email}).",
    }


@router.get("/admin/overview")
def admin_overview(_admin: dict = Depends(require_role(["Administrator"]))):
    """Admin-only: View all users, INR billing, payment approval queue, and unlocked APIs."""
    users = list_users()
    requests = list_payment_requests()
    pending_count = sum(1 for r in requests if r["status"] == "Pending")
    total_monthly_revenue = sum(u.get("monthly_spend", 0) for u in users)
    platform_adoption = {
        p: sum(1 for u in users if p in (u.get("unlocked_platforms") or []))
        for p in ALL_PLATFORMS
    }
    return {
        "total_users": len(users),
        "total_monthly_revenue_inr": total_monthly_revenue,
        "pending_requests_count": pending_count,
        "payment_requests": requests,
        "all_platforms": ALL_PLATFORMS,
        "platform_prices": PLATFORM_PRICES,
        "platform_adoption": platform_adoption,
        "users": users,
    }


@router.post("/admin/requests/{request_id}/approve")
def admin_approve_request(
    request_id: int,
    admin_user: dict = Depends(require_role(["Administrator"])),
):
    """Admin-only: Approve a pending payment request and unlock the user's requested APIs."""
    result = approve_payment_request(request_id, admin_user["email"])
    if result is None:
        raise HTTPException(status_code=404, detail="Payment request not found.")
    updated_req, updated_user = result
    return {
        "request": updated_req,
        "user": updated_user,
        "message": f"Approved ₹{updated_req['amount_inr']:,} payment! Unlocked {', '.join(updated_req['requested_platforms'])} for {updated_user['name']}.",
    }


@router.post("/admin/requests/{request_id}/reject")
def admin_reject_request(
    request_id: int,
    admin_user: dict = Depends(require_role(["Administrator"])),
):
    """Admin-only: Reject a pending payment request without unlocking APIs."""
    updated_req = reject_payment_request(request_id, admin_user["email"])
    if updated_req is None:
        raise HTTPException(status_code=404, detail="Payment request not found.")
    return {
        "request": updated_req,
        "message": f"Rejected request #{request_id} for {updated_req['user_email']}.",
    }


@router.get("/team")
def get_team_members(_admin: dict = Depends(require_role(["Administrator"]))):
    """Admin-only: Return all registered SQLite users."""
    return list_users()
