from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.dependencies import get_current_user
from app.models import User, KpiTarget
from app.schemas import KpiTargetIn
from app.services import kpi

router = APIRouter(prefix="/api/kpis", tags=["KPI Monitoring"])


@router.get("")
def get_kpis(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return kpi.compute(db, user.id)


@router.put("/targets/{key}")
def set_target(key: str, p: KpiTargetIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if key not in kpi.TARGETABLE:
        raise HTTPException(404, f"Targets can be set for: {', '.join(kpi.TARGETABLE)}")
    t = db.query(KpiTarget).filter(KpiTarget.user_id == user.id, KpiTarget.kpi_key == key).first() or KpiTarget(user_id=user.id, kpi_key=key, target_value=p.target_value)
    t.target_value = p.target_value
    db.add(t); db.commit()
    return {"key": key, "target_value": t.target_value}


@router.delete("/targets/{key}", status_code=204)
def clear_target(key: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.query(KpiTarget).filter(KpiTarget.user_id == user.id, KpiTarget.kpi_key == key).delete(); db.commit()
