from app.db.session import SessionLocal
from app.models import User, ContentMetric, SocialAccount, RevenueEntry, SponsorshipDeal
from app.services.sync import sync_account
from app.security import hash_password

DEMO_USERS = [
    ("Demo Creator", "creator@creatoriq.local", "Creator123!", "Creator"),
    ("Demo Agency", "agency@creatoriq.local", "Agency123!", "Agency"),
    ("Demo Marketing", "marketing@creatoriq.local", "Marketing123!", "Marketing Team"),
    ("Demo Admin", "admin@creatoriq.local", "Admin123!", "Administrator"),
]
DEMO_METRICS = [
    ("Product launch reel", "Instagram", 18500, 2100, 180, 95, 16200, 12.8),
    ("Creator tips episode", "YouTube", 12600, 980, 145, 120, 11800, 9.9),
    ("Behind the scenes", "TikTok", 24300, 3200, 260, 310, 22000, 15.4),
    ("Weekly community update", "Instagram", 9400, 870, 110, 62, 8900, 11.7),
]

DEMO_ACCOUNTS = [("YouTube", "@democreator"), ("Instagram", "@democreator"), ("TikTok", "@democreator"),
                 ("Facebook", "Demo Creator Page"), ("LinkedIn", "Demo Creator")]

def seed_demo_data():
    db = SessionLocal()
    try:
        for name, email, password, role in DEMO_USERS:
            user = db.query(User).filter(User.email == email).first()
            if not user:
                user = User(full_name=name, email=email, hashed_password=hash_password(password), role=role)
                db.add(user)
                db.commit()
                db.refresh(user)
            if role == "Creator" and not db.query(ContentMetric).filter(ContentMetric.user_id == user.id).first():
                for title, platform, views, likes, comments, shares, reach, rate in DEMO_METRICS:
                    db.add(ContentMetric(user_id=user.id, content_title=title, platform=platform,
                        views=views, likes=likes, comments=comments, shares=shares,
                        reach=reach, engagement_rate=rate))
                db.commit()
            if role == "Creator" and not db.query(SocialAccount).filter(SocialAccount.user_id == user.id).first():
                # Milestone 2: pre-connect DEMO accounts so analytics screens have data on first run
                for platform, handle in DEMO_ACCOUNTS:
                    acc = SocialAccount(user_id=user.id, platform=platform, handle=handle, mode="demo")
                    db.add(acc); db.commit(); db.refresh(acc)
                    sync_account(db, acc)
            if role == "Creator" and not db.query(RevenueEntry).filter(RevenueEntry.user_id == user.id).first() \
                    and not db.query(SponsorshipDeal).filter(SponsorshipDeal.user_id == user.id).first():
                seed_sample_revenue(db, user.id)
    finally:
        db.close()


def seed_sample_revenue(db, user_id: int):
    """Milestone 3: SAMPLE revenue and sponsorship records for the demo creator only.
    Every row is flagged is_sample=True and labelled as sample data in the UI and reports."""
    import random
    from datetime import datetime, timedelta
    from app.services.revenue import add_months, month_floor, today
    rng = random.Random(f"creatoriq-sample-revenue-{user_id}")
    t = today()
    deals = [("Nova Gear", "Gaming headset launch", 4500.0, "Completed", -9, -7), ("BrightBank", "Finance explainer series", 6000.0, "Active", -2, 2),
             ("FreshBox", "Meal kit integration", 3200.0, "Active", -1, 1), ("Lumen Audio", "Podcast mic review", 2800.0, "Negotiating", 0, 3),
             ("TrailCo", "Outdoor gear collab", 5200.0, "Proposed", 1, 4), ("PixelPay", "App promotion", 1500.0, "Cancelled", -6, -5)]
    objs = []
    for brand, title, value, status, a, b in deals:
        d = SponsorshipDeal(user_id=user_id, brand=brand, title=title, value=value, status=status, start_date=add_months(month_floor(t), a),
                            end_date=add_months(month_floor(t), b) - timedelta(days=1), deliverables="2 videos, 3 posts", is_sample=True)
        db.add(d); objs.append(d)
    db.commit()
    plat = ["YouTube", "Instagram", "TikTok", "Facebook"]
    for i in range(13, -1, -1):
        m = add_months(month_floor(t), -i)
        grow = 1 + (13 - i) * 0.045
        def add(source, platform, title, amount, day, status="received", deal=None):
            when = m + timedelta(days=min(day, 27))
            if when > t:
                when = t
            db.add(RevenueEntry(user_id=user_id, source=source, platform=platform, title=title, amount=round(amount, 2), earned_on=when,
                                status=status, deal_id=deal.id if deal else None, is_sample=True))
        add("Ad Revenue", "YouTube", "YouTube AdSense payout", rng.uniform(900, 1250) * grow, 21)
        add("Ad Revenue", "Facebook", "Facebook in-stream ads", rng.uniform(150, 260) * grow, 24)
        add("Subscription", None, "Channel memberships", rng.uniform(380, 520) * grow, 5)
        add("Affiliate Marketing", rng.choice(plat), "Affiliate commissions", rng.uniform(250, 600) * grow, 14)
        if i % 3 == 0:
            add("Brand Collaboration", rng.choice(plat), "Brand collaboration fee", rng.uniform(700, 1500), 10)
        if i in (9, 8):
            add("Sponsorship", "YouTube", "Nova Gear sponsorship", deals[0][2] / 2, 12, deal=objs[0])
        if i in (2, 1, 0):
            add("Sponsorship", "YouTube", "BrightBank sponsorship payment", deals[1][2] / 4, 15, "pending" if i == 0 else "received", objs[1])
        if i in (1, 0):
            add("Sponsorship", "Instagram", "FreshBox sponsorship payment", deals[2][2] / 3, 8, "pending" if i == 0 else "received", objs[2])
    db.commit()
