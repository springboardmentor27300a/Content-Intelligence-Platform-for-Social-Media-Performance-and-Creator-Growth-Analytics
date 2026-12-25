from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.dependencies import require_roles
from app.models import User

router = APIRouter(prefix="/api/admin", tags=["Administration"])

@router.get("/users")
def list_users(db: Session = Depends(get_db), admin: User = Depends(require_roles("Administrator"))):
    return [{"id": u.id, "full_name": u.full_name, "email": u.email, "role": u.role}
            for u in db.query(User).order_by(User.id).all()]
