from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.dependencies import get_current_user
from app.models import User, ContentMetric

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

@router.get("/summary")
def summary(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    metrics = db.query(ContentMetric).filter(ContentMetric.user_id == user.id).all()
    if not metrics:
        return {"total_views": 0, "total_likes": 0, "total_comments": 0,
                "total_followers": 0, "avg_engagement_rate": 0, "data_status": "No analytics records yet"}
    views = sum(x.views for x in metrics)
    likes = sum(x.likes for x in metrics)
    comments = sum(x.comments for x in metrics)
    return {"total_views": views, "total_likes": likes, "total_comments": comments,
            "total_followers": 12500, "avg_engagement_rate": round(sum(x.engagement_rate for x in metrics)/len(metrics), 2),
            "data_status": "Demo/sample records"}

@router.get("/content-performance")
def content_performance(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(ContentMetric).filter(ContentMetric.user_id == user.id).order_by(ContentMetric.id).all()
    return [{"name": x.content_title, "platform": x.platform, "views": x.views,
             "likes": x.likes, "comments": x.comments, "shares": x.shares,
             "reach": x.reach, "engagement_rate": x.engagement_rate} for x in rows]
