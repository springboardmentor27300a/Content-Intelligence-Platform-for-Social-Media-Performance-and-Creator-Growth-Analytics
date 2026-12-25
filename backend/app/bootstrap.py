"""Create the first administrator in production (where demo seeding is disabled)."""
from app.db.session import SessionLocal
from app.models import User
from app.security import hash_password


def ensure_admin(email: str, password: str, full_name: str = "Administrator") -> bool:
    """Create an Administrator if no user with this email exists. Returns True if created."""
    if not email or not password:
        return False
    if len(password) < 12:
        raise ValueError("Admin password must be at least 12 characters")
    db = SessionLocal()
    try:
        if db.query(User).filter(User.email == email.lower()).first():
            return False
        db.add(User(full_name=full_name, email=email.lower(), hashed_password=hash_password(password), role="Administrator"))
        db.commit()
        return True
    finally:
        db.close()
