from datetime import datetime, timezone, timedelta
from io import BytesIO, StringIO
import csv
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.core.dependencies import require_roles
from app.db.session import get_db
from app.models.user import User
from app.models.monetization import RevenueEntry, Sponsorship, CreatorNotification
from app.models.analytics import ContentPost, SocialConnection
from app.services.analytics import build_analytics

router = APIRouter(prefix="/monetization", tags=["creator IQ Revenue & Reporting"])
creator = require_roles("creator")

class RevenueIn(BaseModel):
    source: str = Field(min_length=2, max_length=40)
    entry_type: str = "income"
    title: str = Field(min_length=2, max_length=180)
    amount: float = Field(gt=0)
    currency: str = "INR"
    entry_date: datetime | None = None
    status: str = "received"
    notes: str = ""

class SponsorshipIn(BaseModel):
    brand: str = Field(min_length=2, max_length=180)
    campaign: str = ""
    amount: float = Field(gt=0)
    currency: str = "INR"
    status: str = "negotiating"
    start_date: datetime | None = None
    end_date: datetime | None = None
    notes: str = ""

def revenue_dict(x):
    return {"id":x.id,"source":x.source,"entry_type":x.entry_type,"title":x.title,"amount":x.amount,"currency":x.currency,"entry_date":x.entry_date,"status":x.status,"notes":x.notes}

def sponsor_dict(x):
    return {"id":x.id,"brand":x.brand,"campaign":x.campaign,"amount":x.amount,"currency":x.currency,"status":x.status,"start_date":x.start_date,"end_date":x.end_date,"notes":x.notes}

@router.get("/summary")
def summary(user: User=Depends(creator), db: Session=Depends(get_db)):
    entries=db.query(RevenueEntry).filter_by(user_id=user.id).all()
    sponsors=db.query(Sponsorship).filter_by(user_id=user.id).all()
    now=datetime.now(timezone.utc); month_start=now.replace(day=1,hour=0,minute=0,second=0,microsecond=0)
    income=sum(x.amount for x in entries if x.entry_type=="income" and x.status=="received")
    expenses=sum(x.amount for x in entries if x.entry_type=="expense" and x.status=="paid")
    monthly_income=sum(x.amount for x in entries if x.entry_type=="income" and x.status=="received" and x.entry_date and x.entry_date.replace(tzinfo=timezone.utc)>=month_start)
    pending=sum(x.amount for x in sponsors if x.status in ("negotiating","agreed","in_progress","pending_payment"))
    paid_sponsor=sum(x.amount for x in sponsors if x.status=="paid")
    a=build_analytics(db,user.id)["metrics"]
    return {"currency":"INR","total_income":round(income,2),"total_expenses":round(expenses,2),"net_profit":round(income-expenses,2),"monthly_income":round(monthly_income,2),"sponsorship_pipeline":round(pending,2),"paid_sponsorships":round(paid_sponsor,2),"sponsorship_count":len(sponsors),"revenue_entries":len(entries),"analytics":{"views":a["views"],"likes":a["likes"],"comments":a["comments"],"shares":a["shares"],"followers":a["followers"],"engagement_rate":a["engagement_rate"],"posts":a["posts"]},"kpis":[{"name":"Monthly income","value":round(monthly_income,2),"unit":"INR","description":"Received income recorded in the current month"},{"name":"Net profit","value":round(income-expenses,2),"unit":"INR","description":"Received income minus paid expenses"},{"name":"Sponsorship pipeline","value":round(pending,2),"unit":"INR","description":"Negotiating, agreed, in-progress and pending-payment deals"},{"name":"Engagement rate","value":a["engagement_rate"],"unit":"%","description":"From available tracked content reach"}]}

@router.get("/revenue")
def list_revenue(user: User=Depends(creator), db: Session=Depends(get_db)):
    return [revenue_dict(x) for x in db.query(RevenueEntry).filter_by(user_id=user.id).order_by(desc(RevenueEntry.entry_date)).all()]

@router.post("/revenue")
def create_revenue(data: RevenueIn, user: User=Depends(creator), db: Session=Depends(get_db)):
    if data.entry_type not in ("income","expense"): raise HTTPException(400,"entry_type must be income or expense")
    if data.status not in ("received","pending","paid","overdue"): raise HTTPException(400,"Invalid status")
    row=RevenueEntry(user_id=user.id,source=data.source,entry_type=data.entry_type,title=data.title,amount=data.amount,currency=data.currency.upper(),entry_date=data.entry_date or datetime.now(timezone.utc),status=data.status,notes=data.notes)
    db.add(row); db.commit(); db.refresh(row)
    return revenue_dict(row)

@router.delete("/revenue/{entry_id}")
def delete_revenue(entry_id:int,user:User=Depends(creator),db:Session=Depends(get_db)):
    row=db.query(RevenueEntry).filter_by(id=entry_id,user_id=user.id).first()
    if not row: raise HTTPException(404,"Revenue entry not found")
    db.delete(row); db.commit(); return {"message":"Revenue entry deleted"}

@router.get("/sponsorships")
def list_sponsorships(user:User=Depends(creator),db:Session=Depends(get_db)):
    return [sponsor_dict(x) for x in db.query(Sponsorship).filter_by(user_id=user.id).order_by(desc(Sponsorship.id)).all()]

@router.post("/sponsorships")
def create_sponsorship(data:SponsorshipIn,user:User=Depends(creator),db:Session=Depends(get_db)):
    allowed=("negotiating","agreed","in_progress","pending_payment","paid","rejected")
    if data.status not in allowed: raise HTTPException(400,"Invalid sponsorship status")
    row=Sponsorship(user_id=user.id,brand=data.brand,campaign=data.campaign,amount=data.amount,currency=data.currency.upper(),status=data.status,start_date=data.start_date,end_date=data.end_date,notes=data.notes)
    db.add(row); db.commit(); db.refresh(row)
    return sponsor_dict(row)

@router.delete("/sponsorships/{sponsor_id}")
def delete_sponsorship(sponsor_id:int,user:User=Depends(creator),db:Session=Depends(get_db)):
    row=db.query(Sponsorship).filter_by(id=sponsor_id,user_id=user.id).first()
    if not row: raise HTTPException(404,"Sponsorship not found")
    db.delete(row); db.commit(); return {"message":"Sponsorship deleted"}

@router.get("/notifications")
def notifications(user:User=Depends(creator),db:Session=Depends(get_db)):
    # Re-evaluate overdue entries and unpaid sponsorships whenever notifications
    # are polled, so alerts appear without requiring a manual Generate button.
    generate_notifications(user=user, db=db)
    return [{"id":n.id,"title":n.title,"message":n.message,"severity":n.severity,"is_read":n.is_read,"created_at":n.created_at} for n in db.query(CreatorNotification).filter_by(user_id=user.id).order_by(desc(CreatorNotification.created_at)).limit(100).all()]

@router.post("/notifications/generate")
def generate_notifications(user:User=Depends(creator),db:Session=Depends(get_db)):
    now=datetime.now(timezone.utc); start=now.replace(day=1,hour=0,minute=0,second=0,microsecond=0)
    pending=db.query(Sponsorship).filter(Sponsorship.user_id==user.id,Sponsorship.status.in_(["pending_payment","agreed"])).all()
    created=[]
    for s in pending:
        title=f"Payment follow-up: {s.brand}"
        exists=db.query(CreatorNotification).filter_by(user_id=user.id,title=title,is_read=False).first()
        if not exists:
            n=CreatorNotification(user_id=user.id,title=title,message=f"{s.campaign or 'Sponsorship'} worth {s.currency} {s.amount:,.2f} is {s.status.replace('_',' ')}. Follow up with the brand.",severity="warning")
            db.add(n); created.append(n)
    late=db.query(RevenueEntry).filter(RevenueEntry.user_id==user.id,RevenueEntry.status=="overdue").all()
    for e in late:
        title=f"Overdue payment: {e.title}"
        if not db.query(CreatorNotification).filter_by(user_id=user.id,title=title,is_read=False).first():
            n=CreatorNotification(user_id=user.id,title=title,message=f"{e.currency} {e.amount:,.2f} is marked overdue.",severity="danger");db.add(n);created.append(n)
    if not created and not db.query(CreatorNotification).filter_by(user_id=user.id).first():
        n=CreatorNotification(user_id=user.id,title="CreatorIQ is ready",message="Add revenue entries and sponsorship deals to monitor monetization KPIs.",severity="info");db.add(n);created.append(n)
    db.commit()
    return {"created":len(created),"message":f"{len(created)} new alert(s) generated."}

@router.post("/notifications/{notification_id}/read")
def mark_read(notification_id:int,user:User=Depends(creator),db:Session=Depends(get_db)):
    n=db.query(CreatorNotification).filter_by(id=notification_id,user_id=user.id).first()
    if not n: raise HTTPException(404,"Notification not found")
    n.is_read=True;db.commit();return {"message":"Notification marked as read"}

def report_rows(user,db):
    rev=db.query(RevenueEntry).filter_by(user_id=user.id).order_by(RevenueEntry.entry_date).all()
    sponsors=db.query(Sponsorship).filter_by(user_id=user.id).all()
    metrics=build_analytics(db,user.id)["metrics"]
    return rev,sponsors,metrics

@router.get("/reports.csv")
def download_csv(user:User=Depends(creator),db:Session=Depends(get_db)):
    rev,sponsors,m=report_rows(user,db)
    out=StringIO(); w=csv.writer(out)
    w.writerow(["CreatorIQ Milestone 3 - Revenue and Analytics Report"])
    w.writerow(["Generated at",datetime.now(timezone.utc).isoformat()])
    w.writerow([]);w.writerow(["Revenue / Expense","Type","Source","Amount","Currency","Status","Date","Notes"])
    for x in rev:w.writerow([x.title,x.entry_type,x.source,x.amount,x.currency,x.status,x.entry_date.isoformat() if x.entry_date else "",x.notes])
    w.writerow([]);w.writerow(["Sponsorships","Brand","Campaign","Amount","Currency","Status"])
    for x in sponsors:w.writerow([x.brand,x.brand,x.campaign,x.amount,x.currency,x.status])
    w.writerow([]);w.writerow(["Analytics KPI","Value"])
    for k in ("views","likes","comments","shares","followers","engagement_rate","posts"):w.writerow([k,m[k]])
    data=out.getvalue().encode("utf-8-sig")
    return StreamingResponse(iter([data]),media_type="text/csv",headers={"Content-Disposition":"attachment; filename=creatoriq_milestone3_report.csv"})

@router.get("/reports.pdf")
def download_pdf(user:User=Depends(creator),db:Session=Depends(get_db)):
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.platypus import SimpleDocTemplate,Paragraph,Spacer,Table,TableStyle
        from reportlab.lib import colors
        from reportlab.lib.styles import getSampleStyleSheet
    except ImportError: raise HTTPException(500,"PDF dependency missing. Run pip install -r requirements.txt and restart backend.")
    rev,sponsors,m=report_rows(user,db)
    buff=BytesIO(); doc=SimpleDocTemplate(buff,pagesize=A4,rightMargin=36,leftMargin=36,topMargin=36,bottomMargin=36)
    styles=getSampleStyleSheet(); story=[Paragraph("CreatorIQ — Revenue & Analytics Report",styles["Title"]),Paragraph(f"Generated: {datetime.now(timezone.utc).strftime('%d %b %Y %H:%M UTC')}",styles["Normal"]),Spacer(1,14)]
    data=[["KPI","Value"],["Total views",str(m["views"])],["Likes",str(m["likes"])],["Comments",str(m["comments"])],["Shares",str(m["shares"])],["Followers",str(m["followers"])],["Engagement rate",f'{m["engagement_rate"]}%']]
    t=Table(data,hAlign="LEFT");t.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,0),colors.HexColor("#17283d")),("TEXTCOLOR",(0,0),(-1,0),colors.white),("GRID",(0,0),(-1,-1),.4,colors.HexColor("#dce5e2")),("PADDING",(0,0),(-1,-1),7)]));story += [Paragraph("Creator performance KPIs",styles["Heading2"]),t,Spacer(1,14)]
    data=[["Revenue / Expense","Type","Amount","Currency","Status"]]+[[x.title,x.entry_type,f"{x.amount:,.2f}",x.currency,x.status] for x in rev]
    t=Table(data,repeatRows=1,hAlign="LEFT");t.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,0),colors.HexColor("#399b8c")),("TEXTCOLOR",(0,0),(-1,0),colors.white),("GRID",(0,0),(-1,-1),.35,colors.grey),("FONTSIZE",(0,0),(-1,-1),8),("PADDING",(0,0),(-1,-1),5)]));story += [Paragraph("Revenue ledger",styles["Heading2"]),t,Spacer(1,14)]
    data=[["Brand","Campaign","Amount","Currency","Status"]]+[[x.brand,x.campaign,f"{x.amount:,.2f}",x.currency,x.status] for x in sponsors]
    t=Table(data,repeatRows=1,hAlign="LEFT");t.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,0),colors.HexColor("#399b8c")),("TEXTCOLOR",(0,0),(-1,0),colors.white),("GRID",(0,0),(-1,-1),.35,colors.grey),("FONTSIZE",(0,0),(-1,-1),8),("PADDING",(0,0),(-1,-1),5)]));story += [Paragraph("Sponsorship pipeline",styles["Heading2"]),t]
    doc.build(story);buff.seek(0)
    return StreamingResponse(iter([buff.getvalue()]),media_type="application/pdf",headers={"Content-Disposition":"attachment; filename=creatoriq_milestone3_report.pdf"})
