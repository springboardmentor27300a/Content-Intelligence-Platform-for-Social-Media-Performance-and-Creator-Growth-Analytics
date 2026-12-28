from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.db.postgres import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.reports import ReportHistory, ReportSchedule
from app.schemas.reports import (
    ReportTypeInfo,
    ReportTypesResponse,
    ReportGenerateRequest,
    ReportHistoryResponse,
    ReportScheduleRequest,
    ReportScheduleResponse,
)
from app.services.reports.generator import (
    REPORT_DEFINITIONS,
    build_pdf_report,
    build_excel_report,
)

router = APIRouter()


def _stream_report_file(
    db: Session,
    user: User,
    report_type: str,
    fmt: str,
    platform: str,
    date_range: str,
    filename: str,
) -> Response:
    if fmt == "pdf":
        data = build_pdf_report(db, user, report_type, platform, date_range)
        media_type = "application/pdf"
    elif fmt == "xlsx":
        data = build_excel_report(db, user, report_type, platform, date_range)
        media_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported format. Supported formats: 'pdf', 'xlsx'",
        )

    return Response(
        content=data,
        media_type=media_type,
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Access-Control-Expose-Headers": "Content-Disposition",
        },
    )


@router.get("/types", response_model=ReportTypesResponse)
def get_report_types(current_user: User = Depends(get_current_user)):
    return ReportTypesResponse(
        report_types=[
            ReportTypeInfo(id=k, name=v["name"], description=v["description"])
            for k, v in REPORT_DEFINITIONS.items()
        ],
        platforms=["All", "YouTube", "Instagram", "TikTok", "Facebook", "X", "LinkedIn"],
        date_ranges=["7d", "30d", "90d"],
        formats=["pdf", "xlsx"],
    )


@router.post("/generate")
def generate_report(
    req: ReportGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report_type = req.report_type.strip().lower()
    fmt = req.format.strip().lower()
    if report_type not in REPORT_DEFINITIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported report type '{req.report_type}'. Allowed: {list(REPORT_DEFINITIONS.keys())}",
        )
    if fmt not in {"pdf", "xlsx"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Format must be 'pdf' or 'xlsx'",
        )

    stamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    filename = f"creatoriq_{report_type}_{req.platform.lower()}_{req.date_range}_{stamp}.{fmt}"

    history = ReportHistory(
        user_id=current_user.id,
        report_type=report_type,
        format=fmt,
        platform=req.platform,
        date_range=req.date_range,
        filename=filename,
    )
    db.add(history)
    db.commit()

    return _stream_report_file(db, current_user, report_type, fmt, req.platform, req.date_range, filename)


@router.get("/history", response_model=List[ReportHistoryResponse])
def get_report_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(ReportHistory)
        .filter(ReportHistory.user_id == current_user.id)
        .order_by(ReportHistory.created_at.desc())
        .limit(30)
        .all()
    )


@router.get("/history/{report_id}/download")
def download_historical_report(
    report_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rec = db.query(ReportHistory).filter(
        ReportHistory.id == report_id,
        ReportHistory.user_id == current_user.id,
    ).first()
    if not rec:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Report record not found")

    return _stream_report_file(
        db,
        current_user,
        rec.report_type,
        rec.format,
        rec.platform,
        rec.date_range,
        rec.filename,
    )


@router.get("/schedule", response_model=List[ReportScheduleResponse])
def get_report_schedules(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(ReportSchedule)
        .filter(ReportSchedule.user_id == current_user.id)
        .order_by(ReportSchedule.updated_at.desc())
        .all()
    )


@router.post("/schedule", response_model=ReportScheduleResponse)
def save_report_schedule(
    req: ReportScheduleRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if req.frequency not in {"weekly", "monthly"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Frequency must be 'weekly' or 'monthly'",
        )

    existing = db.query(ReportSchedule).filter(
        ReportSchedule.user_id == current_user.id,
        ReportSchedule.report_type == req.report_type,
    ).first()

    if existing:
        existing.format = req.format
        existing.platform = req.platform
        existing.frequency = req.frequency
        existing.is_enabled = req.is_enabled
        db.commit()
        db.refresh(existing)
        return existing

    sched = ReportSchedule(
        user_id=current_user.id,
        report_type=req.report_type,
        format=req.format,
        platform=req.platform,
        frequency=req.frequency,
        is_enabled=req.is_enabled,
    )
    db.add(sched)
    db.commit()
    db.refresh(sched)
    return sched
