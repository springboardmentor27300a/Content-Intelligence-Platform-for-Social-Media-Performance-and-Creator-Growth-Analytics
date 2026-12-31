from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.dependencies import require_roles
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import UserResponse

router = APIRouter(prefix="/admin", tags=["Administration"])


@router.get("/users", response_model=list[UserResponse])
def list_users(
    current_user: User = Depends(require_roles("administrator")),
    db: Session = Depends(get_db),
):
    return db.query(User).order_by(User.id.asc()).all()
