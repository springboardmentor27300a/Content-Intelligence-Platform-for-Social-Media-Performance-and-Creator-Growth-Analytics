from fastapi import APIRouter
from app.database import db
from datetime import datetime, timedelta
import random

router = APIRouter(prefix="/trends", tags=["Growth & Trend Analysis"])

@router.get("/hashtags")
def get_trending_hashtags():
    return db.trending_hashtags

@router.get("/radar")
def get_viral_radar():
    return [
        {
            "trend_name": "Lofi Synth Cyberpunk Audio Loop",
            "type": "Sound / Audio",
            "lifecycle": "Exploding 🚀",
            "potential_reach_multiplier": "3.5x",
            "platforms": ["TikTok", "Instagram Reels"],
            "vibe_check": "High aesthetic retention for vlog b-rolls"
        },
        {
            "trend_name": "POV: 3-Second Flash Cuts Hook",
            "type": "Editing Technique",
            "lifecycle": "Peak Virality 🔥",
            "potential_reach_multiplier": "4.2x",
            "platforms": ["YouTube Shorts", "TikTok"],
            "vibe_check": "Stops 87% scroll rate immediately"
        },
        {
            "trend_name": "Ultra-Transparent Deal Breakdown",
            "type": "Format / Content",
            "lifecycle": "Emerging 📈",
            "potential_reach_multiplier": "2.8x",
            "platforms": ["LinkedIn", "X (Twitter)", "YouTube"],
            "vibe_check": "Builds unmatched high-trust engagement"
        },
        {
            "trend_name": "ASMR Macro Unboxing Aesthetic",
            "type": "Visual Style",
            "lifecycle": "Steady Trend ✨",
            "potential_reach_multiplier": "2.2x",
            "platforms": ["TikTok", "Instagram"],
            "vibe_check": "High saves and product affiliate conversions"
        }
    ]

@router.get("/forecast")
def get_reach_forecast(days: int = 60):
    """Predictive linear and exponential reach forecast based on historical momentum"""
    base_date = datetime.now()
    forecast = []
    
    current_reach = 9600000
    daily_momentum = 85000
    
    step = 1 if days <= 14 else 3
    for i in range(1, days + 1, step):
        day_date = base_date + timedelta(days=i)
        # Conservative model
        conservative = int(current_reach + (daily_momentum * i * 0.8))
        # Expected model
        expected = int(current_reach + (daily_momentum * i * (1.0 + (i * 0.005))))
        # Viral breakout model
        viral = int(current_reach + (daily_momentum * i * (1.3 + (i * 0.015))))
        
        forecast.append({
            "day": f"+{i}d",
            "date": day_date.strftime("%b %d"),
            "conservative": conservative,
            "expected": expected,
            "viral_breakout": viral
        })
    
    return {
        "current_reach": current_reach,
        "forecast_horizon_days": days,
        "estimated_growth_percentage": "+46.5%",
        "confidence_interval": "94.2%",
        "series": forecast
    }
