from typing import Literal
from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.dependencies import get_current_user
from app.models import User, ReportRecord
from app.schemas import ReportRequest
from app.services import reports as svc, exporters

router = APIRouter(prefix="/api/reports", tags=["Reports & Export"])
MIME = {"pdf": "application/pdf", "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}


def _log(db, user, doc, fmt):
    db.add(ReportRecord(user_id=user.id, report_type=doc["type"], period_days=doc["days"], format=fmt, title=doc["title"]))
    db.commit()


@router.get("/types")
def types(user: User = Depends(get_current_user)):
    return [{"type": k, "title": v} for k, v in svc.TYPES.items()]


@router.post("/generate")
def generate(p: ReportRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    doc = svc.build(db, user, p.report_type, p.days)
    _log(db, user, doc, "preview")
    return doc


@router.get("/export")
def export(report_type: Literal["revenue", "audience", "engagement", "content"], format: Literal["pdf", "xlsx"] = "pdf",
           days: int = Query(30, ge=7, le=365), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    doc = svc.build(db, user, report_type, days)
    data = exporters.to_pdf(doc) if format == "pdf" else exporters.to_xlsx(doc)
    _log(db, user, doc, format)
    return Response(content=data, media_type=MIME[format],
                    headers={"Content-Disposition": f'attachment; filename="creatoriq_{report_type}_report_{days}d.{format}"'})


@router.get("/history")
def history(limit: int = Query(20, ge=1, le=100), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(ReportRecord).filter(ReportRecord.user_id == user.id).order_by(ReportRecord.id.desc()).limit(limit)
    return [{"id": r.id, "report_type": r.report_type, "title": r.title, "period_days": r.period_days, "format": r.format, "created_at": r.created_at.isoformat()} for r in rows]
