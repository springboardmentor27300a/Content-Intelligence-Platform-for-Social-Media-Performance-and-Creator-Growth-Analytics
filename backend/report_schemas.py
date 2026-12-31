from pydantic import BaseModel
from datetime import date
from typing import Optional


class ReportResponse(BaseModel):
    report_type: str
    generated_at: str
    total_revenue: float
    total_sponsorships: int
    total_deal_value: float
    total_notifications: int
