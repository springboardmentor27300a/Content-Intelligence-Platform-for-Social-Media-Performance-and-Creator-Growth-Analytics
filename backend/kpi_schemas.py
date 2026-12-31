from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime


class KPICreate(BaseModel):
    kpi_name: str = Field(min_length=2, max_length=100)
    target_value: float = Field(gt=0)
    actual_value: float = Field(default=0, ge=0)
    period: str = Field(default="monthly", max_length=50)


class KPIUpdate(BaseModel):
    actual_value: float = Field(ge=0)


class KPIResponse(BaseModel):
    kpi_id: int
    user_id: int
    kpi_name: str
    target_value: float
    actual_value: float
    period: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
