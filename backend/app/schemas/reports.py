from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class ReportTypeInfo(BaseModel):
    id: str
    name: str
    description: str


class ReportTypesResponse(BaseModel):
    report_types: List[ReportTypeInfo]
    platforms: List[str]
    date_ranges: List[str]
    formats: List[str]


class ReportGenerateRequest(BaseModel):
    report_type: str = Field(default="analytics", description="analytics, audience, revenue, growth, platform_comparison")
    format: str = Field(default="pdf", description="pdf or xlsx")
    platform: str = Field(default="All")
    date_range: str = Field(default="30d")


class ReportHistoryResponse(BaseModel):
    id: str
    user_id: str
    report_type: str
    format: str
    platform: str
    date_range: str
    filename: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ReportScheduleRequest(BaseModel):
    report_type: str = Field(default="analytics")
    format: str = Field(default="pdf")
    platform: str = Field(default="All")
    frequency: str = Field(default="weekly", description="weekly or monthly")
    is_enabled: bool = True


class ReportScheduleResponse(BaseModel):
    id: str
    user_id: str
    report_type: str
    format: str
    platform: str
    frequency: str
    is_enabled: bool
    updated_at: datetime

    model_config = {"from_attributes": True}
