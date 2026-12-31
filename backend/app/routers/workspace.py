from datetime import datetime
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.core.dependencies import get_current_user, require_roles
from app.db.session import get_db
from app.models.user import User
from app.models.workspace import WorkspaceItem

router = APIRouter(prefix="/workspace", tags=["Role Workspaces"])
workspace_roles = require_roles("agency", "marketing_team")


class WorkspaceItemCreate(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    partner_or_platform: str = Field(default="", max_length=120)
    description: str = Field(default="", max_length=3000)
    budget: float = Field(default=0, ge=0)
    status: Literal["planned", "in_progress", "completed", "on_hold"] = "planned"


def serialize(item: WorkspaceItem):
    return {
        "id": item.id,
        "title": item.title,
        "partner_or_platform": item.partner_or_platform,
        "description": item.description,
        "budget": item.budget,
        "status": item.status,
        "created_at": item.created_at,
        "owner_role": item.owner_role,
    }


@router.get("/items")
def list_items(
    user: User = Depends(workspace_roles),
    db: Session = Depends(get_db),
):
    rows = db.query(WorkspaceItem).filter(
        WorkspaceItem.owner_user_id == user.id,
        WorkspaceItem.owner_role == user.role,
    ).order_by(WorkspaceItem.created_at.desc()).all()
    return [serialize(row) for row in rows]


@router.post("/items", status_code=201)
def create_item(
    data: WorkspaceItemCreate,
    user: User = Depends(workspace_roles),
    db: Session = Depends(get_db),
):
    item = WorkspaceItem(
        owner_user_id=user.id,
        owner_role=user.role,
        title=data.title.strip(),
        partner_or_platform=data.partner_or_platform.strip(),
        description=data.description.strip(),
        budget=data.budget,
        status=data.status,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return serialize(item)


@router.delete("/items/{item_id}")
def delete_item(
    item_id: int,
    user: User = Depends(workspace_roles),
    db: Session = Depends(get_db),
):
    item = db.query(WorkspaceItem).filter(
        WorkspaceItem.id == item_id,
        WorkspaceItem.owner_user_id == user.id,
        WorkspaceItem.owner_role == user.role,
    ).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Workspace item not found")
    db.delete(item)
    db.commit()
    return {"message": "Workspace item deleted"}
