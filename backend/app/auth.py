from datetime import datetime, timedelta
from typing import Optional, List
from jose import JWTError, jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from app.config import settings
from app.database import db
from app.user_db import ALL_PLATFORMS, get_user_by_email, row_to_public_user

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/login", auto_error=False)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def get_current_user(token: Optional[str] = Depends(oauth2_scheme)) -> dict:
    """Resolve authenticated user from JWT Bearer token against SQLite users.db."""
    if token:
        try:
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            email: Optional[str] = payload.get("sub")
            if email:
                row = get_user_by_email(email)
                if row is not None:
                    return row_to_public_user(row)
                demo_user = db.users.get(email)
                if demo_user:
                    return {k: v for k, v in demo_user.items() if k != "password_hash"}
        except JWTError:
            pass

    default_user = db.users["creator@creatoriq.io"]
    return {k: v for k, v in default_user.items() if k != "password_hash"}


def require_authenticated_user(token: Optional[str] = Depends(oauth2_scheme)) -> dict:
    """Strictly require a valid JWT token mapped to an existing SQLite user."""
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        email: Optional[str] = payload.get("sub")
        if not email:
            raise HTTPException(status_code=401, detail="Invalid token.")
        row = get_user_by_email(email)
        if row is None:
            raise HTTPException(status_code=401, detail="User not found.")
        return row_to_public_user(row)
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
        )


def require_role(allowed_roles: List[str]):
    def role_checker(current_user: dict = Depends(require_authenticated_user)):
        if current_user.get("role") not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required role: {', '.join(allowed_roles)}.",
            )
        return current_user
    return role_checker


def get_user_unlocked_platforms(current_user: Optional[dict]) -> List[str]:
    """Return live + unlocked platforms for the current user; Administrators get all platforms."""
    if not current_user:
        return list(ALL_PLATFORMS)
    if current_user.get("role") == "Administrator":
        return list(ALL_PLATFORMS)
    unlocked = current_user.get("unlocked_platforms")
    if isinstance(unlocked, list):
        from app.live_social import get_admin_api_config
        online_set = set()
        for p in db.platforms:
            cfg = get_admin_api_config(p["platform"])
            is_on = bool(cfg["enabled"]) if cfg.get("in_db") else bool(p.get("connected"))
            if is_on:
                online_set.add(p["platform"])
        return [p for p in unlocked if p in ALL_PLATFORMS and p in online_set]
    return []
