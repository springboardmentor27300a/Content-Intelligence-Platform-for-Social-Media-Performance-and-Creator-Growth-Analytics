import os
import sys
import math
import random
from datetime import datetime, date, timedelta, timezone

# Add backend directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.db.postgres import SessionLocal, Base, engine
from app.db.mongo import mongo_manager
from app.db.redis_client import redis_client
from app.core.security import get_password_hash
from app.models.user import Role, User, CreatorProfile, AgencyProfile
from app.models.metrics import SocialAccount, ContentMetricsSummary, SyncJobLog
from app.models.revenue import RevenueEntry, SponsorshipDeal
from app.models.notifications import Notification, AlertRule
from app.models.reports import ReportHistory, ReportSchedule

def seed_database():
    print("========================================")
    print("[*] CreatorIQ: Seeding Initial Datasets (Milestone 3)...")
    print("========================================")

    # 1. Initialize Relational Tables
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # 2. Seed Roles
        role_names = ["Creator", "Agency", "Marketing Team", "Administrator"]
        roles_map = {}
        for r_name in role_names:
            role = db.query(Role).filter(Role.name == r_name).first()
            if not role:
                role = Role(
                    name=r_name,
                    description=f"System role for {r_name} users"
                )
                db.add(role)
                db.flush()
            roles_map[r_name] = role
        print(f"[OK] Verified {len(roles_map)} system roles.")

        # 3. Seed Users
        seed_password = os.getenv("SEED_DEMO_PASSWORD", "").strip()
        demo_users_data = [
            {
                "email": "creator@creatoriq.com",
                "full_name": "Alex Rivera",
                "role": "Creator",
                "handle": "@alexrivera_tech",
                "niche": "Tech & Software Engineering",
                "bio": "Building full-stack systems and sharing engineering insights with 1.4M+ developers across 6 platforms.",
                "target_revenue": 22500.00
            },
            {
                "email": "agency@creatoriq.com",
                "full_name": "Apex Talent Group",
                "role": "Agency",
                "agency_name": "Apex Talent & Creator Management",
                "creators_count": 24
            },
            {
                "email": "marketing@creatoriq.com",
                "full_name": "Morgan Taylor",
                "role": "Marketing Team"
            },
            {
                "email": "admin@creatoriq.com",
                "full_name": "System Administrator",
                "role": "Administrator"
            }
        ]

        seeded_users = {}
        for udata in demo_users_data:
            user = db.query(User).filter(User.email == udata["email"]).first()
            if not user:
                if not seed_password:
                    raise RuntimeError(
                        "SEED_DEMO_PASSWORD environment variable must be set before seeding new user accounts."
                    )
                user = User(
                    email=udata["email"],
                    hashed_password=get_password_hash(seed_password),
                    full_name=udata["full_name"],
                    role_id=roles_map[udata["role"]].id,
                    is_active=True,
                    is_verified=True
                )
                db.add(user)
                db.flush()

                if udata["role"] == "Creator":
                    c_prof = CreatorProfile(
                        user_id=user.id,
                        handle=udata.get("handle"),
                        bio=udata.get("bio"),
                        niche=udata.get("niche"),
                        primary_platform="YouTube",
                        target_monthly_revenue=udata.get("target_revenue", 22500.00),
                        website_url="https://alexrivera.dev"
                    )
                    db.add(c_prof)
                elif udata["role"] == "Agency":
                    a_prof = AgencyProfile(
                        user_id=user.id,
                        agency_name=udata.get("agency_name"),
                        company_registration="US-DEL-984210",
                        managed_creators_count=udata.get("creators_count", 12),
                        contact_phone="+1 (555) 392-8411"
                    )
                    db.add(a_prof)
            seeded_users[udata["email"]] = user

        db.commit()
        print(f"[OK] Verified {len(seeded_users)} demo users across all roles.")

        # 4. Seed Connected Social Accounts for Primary Creator (All 6 Platforms!)
        creator_user = seeded_users["creator@creatoriq.com"]
        platforms_meta = [
            {"platform": "YouTube", "username": "AlexRiveraTech", "followers": 542000, "avatar": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150"},
            {"platform": "Instagram", "username": "alexrivera_dev", "followers": 385000, "avatar": "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150"},
            {"platform": "TikTok", "username": "alexrivera_codes", "followers": 298000, "avatar": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150"},
            {"platform": "Facebook", "username": "alexrivera_dev", "followers": 185000, "avatar": "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150"},
            {"platform": "X", "username": "alexrivera", "followers": 98500, "avatar": "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150"},
            {"platform": "LinkedIn", "username": "alexrivera-tech", "followers": 48500, "avatar": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150"}
        ]

        social_accounts_map = {}
        for p in platforms_meta:
            sa = db.query(SocialAccount).filter(
                SocialAccount.user_id == creator_user.id,
                SocialAccount.platform == p["platform"]
            ).first()
            if not sa:
                sa = SocialAccount(
                    user_id=creator_user.id,
                    platform=p["platform"],
                    platform_user_id=f"ext_{p['platform'].lower()}_{p['username']}",
                    platform_username=p["username"],
                    profile_avatar_url=p["avatar"],
                    is_connected=True,
                    sync_status="success",
                    last_synced_at=datetime.now(timezone.utc)
                )
                db.add(sa)
                db.flush()
            else:
                sa.sync_status = "success"
                sa.last_synced_at = datetime.now(timezone.utc)
            social_accounts_map[p["platform"]] = sa

        db.commit()
        print(f"[OK] Verified {len(social_accounts_map)} connected platform accounts (YouTube, Instagram, TikTok, Facebook, X, LinkedIn).")

        # 5. Seed 90 Days of Time-Series Metrics in PostgreSQL
        # Check if Facebook is missing in content metrics or if saves/watch_time need seeding
        fb_metric_count = db.query(ContentMetricsSummary).filter(
            ContentMetricsSummary.user_id == creator_user.id,
            ContentMetricsSummary.platform == "Facebook"
        ).count()

        today = date.today()
        if fb_metric_count < 90:
            print("[...] Generating 90 days of multi-platform metrics (views, saves, watch time)...")
            metrics_to_add = []

            for i in range(90, 0, -1):
                cur_date = today - timedelta(days=i)
                progress_factor = 1.0 + (90 - i) * 0.003

                for p in platforms_meta:
                    p_name = p["platform"]
                    sa_id = social_accounts_map[p_name].id

                    # Check if already exists for this date and platform
                    existing_entry = db.query(ContentMetricsSummary).filter(
                        ContentMetricsSummary.user_id == creator_user.id,
                        ContentMetricsSummary.platform == p_name,
                        ContentMetricsSummary.metric_date == cur_date
                    ).first()

                    if existing_entry:
                        if not existing_entry.total_saves or existing_entry.total_saves == 0:
                            existing_entry.total_saves = int(existing_entry.total_likes * 0.22)
                        if not existing_entry.watch_time_hours or float(existing_entry.watch_time_hours) == 0.0:
                            existing_entry.watch_time_hours = round(existing_entry.total_views * 0.008, 1)
                        continue

                    base_f = int(p["followers"] * (0.85 + (90 - i) * 0.0016))
                    views_multiplier = {
                        "YouTube": 38000,
                        "Instagram": 26000,
                        "TikTok": 34000,
                        "Facebook": 18000,
                        "X": 9500,
                        "LinkedIn": 4200
                    }[p_name]

                    dow_factor = 1.25 if cur_date.weekday() in [2, 3, 5] else 0.9
                    views = int(views_multiplier * progress_factor * dow_factor * (0.8 + random.random() * 0.4))
                    likes = int(views * random.uniform(0.06, 0.09))
                    comments = int(views * random.uniform(0.008, 0.016))
                    shares = int(views * random.uniform(0.005, 0.02))
                    saves = int(likes * random.uniform(0.18, 0.35))
                    watch_time = round(views * random.uniform(0.006, 0.012), 1)
                    reach = int(views * 1.35)

                    er = round(((likes + comments + shares + saves) / max(reach, 1)) * 100, 2)
                    rev_per_1k = {"YouTube": 4.5, "Instagram": 3.0, "TikTok": 1.8, "Facebook": 2.2, "X": 1.2, "LinkedIn": 8.0}[p_name]
                    daily_rev = round((views / 1000.0) * rev_per_1k, 2)

                    metric_rec = ContentMetricsSummary(
                        user_id=creator_user.id,
                        social_account_id=sa_id,
                        platform=p_name,
                        metric_date=cur_date,
                        followers_count=base_f,
                        total_views=views,
                        total_likes=likes,
                        total_comments=comments,
                        total_shares=shares,
                        total_saves=saves,
                        watch_time_hours=watch_time,
                        total_reach=reach,
                        engagement_rate=er,
                        estimated_revenue=daily_rev
                    )
                    metrics_to_add.append(metric_rec)

            if metrics_to_add:
                db.bulk_save_objects(metrics_to_add)
            db.commit()
            print(f"[OK] Multi-platform metrics verified in relational database.")

        # 6. Seed SyncJobLog Records
        existing_logs = db.query(SyncJobLog).filter(SyncJobLog.user_id == creator_user.id).count()
        if existing_logs < 6:
            for p_name, sa in social_accounts_map.items():
                log = SyncJobLog(
                    user_id=creator_user.id,
                    social_account_id=sa.id,
                    platform=p_name,
                    status="completed",
                    items_synced=12,
                    started_at=datetime.now(timezone.utc) - timedelta(minutes=random.randint(10, 180)),
                    completed_at=datetime.now(timezone.utc)
                )
                db.add(log)
            db.commit()
            print("[OK] Seeded initial synchronization audit logs in PostgreSQL.")

        # 7. Seed MongoDB Collections (`raw_social_posts`, `audience_demographics_snapshots`, `audience_active_hours_snapshots`)
        if mongo_manager.is_connected and mongo_manager.db is not None:
            raw_posts_coll = mongo_manager.get_collection("raw_social_posts")
            demographics_coll = mongo_manager.get_collection("audience_demographics_snapshots")
            hourly_coll = mongo_manager.get_collection("audience_active_hours_snapshots")

            if raw_posts_coll is not None:
                raw_posts_coll.delete_many({"user_id": creator_user.id})
                posts_data = [
                    # YouTube
                    {
                        "user_id": creator_user.id,
                        "platform": "YouTube",
                        "external_post_id": "yt-2026-001",
                        "title": "Mastering Full-Stack System Design: Microservices to Scale",
                        "post_type": "video",
                        "url": "https://youtube.com/watch?v=sysdesign2026",
                        "thumbnail_url": "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600",
                        "published_at": (datetime.now(timezone.utc) - timedelta(days=2)).isoformat(),
                        "metrics": {
                            "views": 482500,
                            "likes": 32100,
                            "comments": 1420,
                            "shares": 5230,
                            "saves": 8900,
                            "watch_time_hours": 4210.5,
                            "reach": 651000,
                            "engagement_rate": 8.03
                        },
                        "tags": ["systemdesign", "fastapi", "python", "softwareengineering", "tech"]
                    },
                    {
                        "user_id": creator_user.id,
                        "platform": "YouTube",
                        "external_post_id": "yt-2026-002",
                        "title": "FastAPI + Celery + Redis: Building Production Ingestion Pipelines",
                        "post_type": "video",
                        "url": "https://youtube.com/watch?v=fastapicelery",
                        "thumbnail_url": "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=600",
                        "published_at": (datetime.now(timezone.utc) - timedelta(days=5)).isoformat(),
                        "metrics": {
                            "views": 340100,
                            "likes": 21400,
                            "comments": 870,
                            "shares": 3200,
                            "saves": 5400,
                            "watch_time_hours": 2890.0,
                            "reach": 459000,
                            "engagement_rate": 7.49
                        },
                        "tags": ["fastapi", "celery", "redis", "python"]
                    },
                    # Instagram
                    {
                        "user_id": creator_user.id,
                        "platform": "Instagram",
                        "external_post_id": "ig-2026-001",
                        "title": "5 Clean Code Patterns Every Senior Developer Uses in 2026",
                        "post_type": "reel",
                        "url": "https://instagram.com/reel/cleancode2026",
                        "thumbnail_url": "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600",
                        "published_at": (datetime.now(timezone.utc) - timedelta(days=3)).isoformat(),
                        "metrics": {
                            "views": 315400,
                            "likes": 28700,
                            "comments": 980,
                            "shares": 8400,
                            "saves": 14200,
                            "watch_time_hours": 1420.0,
                            "reach": 403000,
                            "engagement_rate": 9.12
                        },
                        "tags": ["cleancode", "programming", "python", "devtips"]
                    },
                    {
                        "user_id": creator_user.id,
                        "platform": "Instagram",
                        "external_post_id": "ig-2026-002",
                        "title": "How PostgreSQL Indexes ACTUALLY Work Under The Hood",
                        "post_type": "carousel",
                        "url": "https://instagram.com/p/pgindexes",
                        "thumbnail_url": "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600",
                        "published_at": (datetime.now(timezone.utc) - timedelta(days=6)).isoformat(),
                        "metrics": {
                            "views": 195000,
                            "likes": 19200,
                            "comments": 1120,
                            "shares": 6400,
                            "saves": 15400,
                            "watch_time_hours": 950.0,
                            "reach": 249000,
                            "engagement_rate": 11.20
                        },
                        "tags": ["postgresql", "databases", "backend", "developer"]
                    },
                    # TikTok
                    {
                        "user_id": creator_user.id,
                        "platform": "TikTok",
                        "external_post_id": "tt-2026-001",
                        "title": "Why Polyglot Persistence (SQL + MongoDB) Destroys Monolithic Stores",
                        "post_type": "short",
                        "url": "https://tiktok.com/@creator/video/polyglot",
                        "thumbnail_url": "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600",
                        "published_at": (datetime.now(timezone.utc) - timedelta(days=1)).isoformat(),
                        "metrics": {
                            "views": 274900,
                            "likes": 24300,
                            "comments": 1210,
                            "shares": 11500,
                            "saves": 8400,
                            "watch_time_hours": 680.0,
                            "reach": 390000,
                            "engagement_rate": 8.84
                        },
                        "tags": ["codetok", "programming", "databases", "webdev"]
                    },
                    # Facebook
                    {
                        "user_id": creator_user.id,
                        "platform": "Facebook",
                        "external_post_id": "fb-2026-001",
                        "title": "Demystifying System Design: Microservice Patterns for Enterprise Apps",
                        "post_type": "video",
                        "url": "https://facebook.com/watch/sysdesign",
                        "thumbnail_url": "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600",
                        "published_at": (datetime.now(timezone.utc) - timedelta(days=4)).isoformat(),
                        "metrics": {
                            "views": 142000,
                            "likes": 11200,
                            "comments": 840,
                            "shares": 2900,
                            "saves": 3100,
                            "watch_time_hours": 1250.0,
                            "reach": 184000,
                            "engagement_rate": 7.25
                        },
                        "tags": ["softwareengineering", "techcommunity", "cloudarchitecture"]
                    },
                    # X / Twitter
                    {
                        "user_id": creator_user.id,
                        "platform": "X",
                        "external_post_id": "x-2026-001",
                        "title": "Thread: The Real Reason Most Tech Debt Isn't Bad Code, It's Bad Abstractions",
                        "post_type": "thread",
                        "url": "https://x.com/creator/status/techdebt",
                        "thumbnail_url": "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600",
                        "published_at": (datetime.now(timezone.utc) - timedelta(days=1)).isoformat(),
                        "metrics": {
                            "views": 198000,
                            "likes": 14200,
                            "comments": 840,
                            "shares": 3900,
                            "saves": 8700,
                            "watch_time_hours": 180.0,
                            "reach": 227000,
                            "engagement_rate": 6.25
                        },
                        "tags": ["techdebt", "systemdesign", "softwarearchitecture"]
                    },
                    # LinkedIn
                    {
                        "user_id": creator_user.id,
                        "platform": "LinkedIn",
                        "external_post_id": "li-2026-001",
                        "title": "How Creator Economy Analytics Mirrors Enterprise B2B SaaS Funnels",
                        "post_type": "article",
                        "url": "https://linkedin.com/pulse/creatoreconomy",
                        "thumbnail_url": "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600",
                        "published_at": (datetime.now(timezone.utc) - timedelta(days=7)).isoformat(),
                        "metrics": {
                            "views": 84300,
                            "likes": 5900,
                            "comments": 430,
                            "shares": 950,
                            "saves": 2400,
                            "watch_time_hours": 480.0,
                            "reach": 102000,
                            "engagement_rate": 5.82
                        },
                        "tags": ["leadership", "careers", "engineeringmanagement", "startups"]
                    }
                ]
                raw_posts_coll.insert_many(posts_data)
                print(f"[OK] Seeded {len(posts_data)} multi-platform posts into MongoDB raw_social_posts.")

            if demographics_coll is not None:
                demographics_coll.delete_many({"user_id": creator_user.id})
                demo_doc = {
                    "user_id": creator_user.id,
                    "platform": "Cross-Platform",
                    "snapshot_date": today.isoformat(),
                    "gender_distribution": {"male": 62.4, "female": 34.2, "other": 3.4},
                    "age_distribution": {
                        "13-17": 3.5,
                        "18-24": 39.2,
                        "25-34": 44.1,
                        "35-44": 9.8,
                        "45-54": 2.4,
                        "55+": 1.0
                    },
                    "top_countries": [
                        {"country": "United States", "code": "US", "percentage": 38.4, "flag": "🇺🇸"},
                        {"country": "India", "code": "IN", "percentage": 24.1, "flag": "🇮🇳"},
                        {"country": "United Kingdom", "code": "GB", "percentage": 13.8, "flag": "🇬🇧"},
                        {"country": "Germany", "code": "DE", "percentage": 8.1, "flag": "🇩🇪"},
                        {"country": "Canada", "code": "CA", "percentage": 6.4, "flag": "🇨🇦"}
                    ],
                    "top_cities": [
                        {"city": "San Francisco", "percentage": 15.1},
                        {"city": "London", "percentage": 12.2},
                        {"city": "Bengaluru", "percentage": 10.4},
                        {"city": "New York", "percentage": 9.6},
                        {"city": "Berlin", "percentage": 5.8}
                    ],
                    "device_usage": {
                        "Mobile": 74.2,
                        "Desktop": 21.0,
                        "Tablet": 3.8,
                        "Connected TV": 1.0
                    }
                }
                demographics_coll.insert_one(demo_doc)
                print("[OK] Seeded detailed demographics snapshot into MongoDB.")

            if hourly_coll is not None:
                hourly_coll.delete_many({"user_id": creator_user.id})
                days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
                matrix = []
                for d_idx, day in enumerate(days):
                    for h in range(24):
                        base = 20
                        if 13 <= h <= 20:
                            base += 50
                        if d_idx in [1, 2, 4]:
                            base += 15
                        intensity = min(100, max(5, int(base + (h % 5) * 3)))
                        matrix.append({"day": day, "hour": h, "intensity": intensity})
                hourly_coll.insert_one({
                    "user_id": creator_user.id,
                    "platform": "Cross-Platform",
                    "snapshot_date": today.isoformat(),
                    "heatmap": matrix
                })
                print("[OK] Seeded 7x24 audience active hours heatmap into MongoDB.")

        # 7.5 Seed Milestone 3 Revenue Entries, Sponsorship Deals, Notifications, Alert Rules & Report History
        existing_rev_count = db.query(RevenueEntry).filter(RevenueEntry.creator_id == creator_user.id).count()
        if existing_rev_count == 0:
            print("[...] Seeding Milestone 3 revenue entries across all 5 monetization sources...")
            rev_samples = [
                # Last 7 days
                (1, "YouTube", "Ad Revenue", 1840.50, "Paid", "YouTube Partner AdSense daily pool"),
                (2, "YouTube", "Sponsorships", 6500.00, "Paid", "Vercel Cloud Next.js 15 deep-dive integration"),
                (3, "Instagram", "Affiliate Marketing", 920.25, "Paid", "Developer gear & desk setup affiliate links"),
                (4, "TikTok", "Brand Collaborations", 2400.00, "Paid", "Supabase 60s showcase Reel/TikTok bundle"),
                (5, "YouTube", "Subscription Revenue", 780.00, "Paid", "YouTube Channel Memberships tier payout"),
                (6, "X", "Ad Revenue", 345.80, "Paid", "X Creator Ad Revenue share"),
                # 8 - 30 days
                (9, "YouTube", "Ad Revenue", 2150.00, "Paid", "AdSense mid-month performance bonus"),
                (12, "LinkedIn", "Sponsorships", 3800.00, "Paid", "Postman API Enterprise newsletter sponsor"),
                (14, "Instagram", "Brand Collaborations", 2950.00, "Paid", "Raycast Mac productivity carousel"),
                (17, "YouTube", "Affiliate Marketing", 1420.75, "Paid", "Cloud & hosting partner referral payout"),
                (20, "TikTok", "Ad Revenue", 680.40, "Paid", "TikTok Creativity Program payout"),
                (23, "YouTube", "Subscription Revenue", 890.00, "Paid", "Patreon & channel memberships batch"),
                (26, "X", "Affiliate Marketing", 510.00, "Paid", "Course & SaaS thread referrals"),
                (28, "Facebook", "Ad Revenue", 415.20, "Paid", "In-stream video ad monetization"),
                # 31 - 90 days (for growth delta & 90d charts)
                (36, "YouTube", "Sponsorships", 5800.00, "Paid", "Datadog observability benchmark sponsorship"),
                (42, "YouTube", "Ad Revenue", 3120.00, "Paid", "Previous month YouTube AdSense"),
                (48, "Instagram", "Brand Collaborations", 2600.00, "Paid", "Linear Engineering Workflow series"),
                (55, "TikTok", "Affiliate Marketing", 1180.00, "Paid", "Tech accessories affiliate cycle"),
                (62, "YouTube", "Subscription Revenue", 840.00, "Paid", "Previous month memberships"),
                (71, "LinkedIn", "Sponsorships", 3200.00, "Paid", "Docker Desktop team feature"),
                (80, "YouTube", "Ad Revenue", 2890.00, "Paid", "Historical AdSense settlement"),
            ]
            for days_ago, plat, src, amt, st, note in rev_samples:
                db.add(RevenueEntry(
                    creator_id=creator_user.id,
                    platform=plat,
                    source_type=src,
                    amount=amt,
                    currency="USD",
                    transaction_date=today - timedelta(days=days_ago),
                    status=st,
                    notes=note,
                ))
            db.commit()
            print(f"[OK] Seeded {len(rev_samples)} revenue entries.")

        existing_deals_count = db.query(SponsorshipDeal).filter(SponsorshipDeal.creator_id == creator_user.id).count()
        if existing_deals_count == 0:
            deals_samples = [
                ("Vercel", "Next.js 15 Full-Stack Performance Benchmarks", "YouTube", 6500.00, "Paid", today - timedelta(days=15), today - timedelta(days=2), "1x Dedicated 12-min Video + Pinned Comment"),
                ("Supabase", "Realtime Postgres Sync Architecture Short", "TikTok", 2400.00, "Completed", today - timedelta(days=10), today + timedelta(days=4), "2x Short-form Videos + Story Link"),
                ("Raycast", "Developer Productivity Stack Breakdown", "Instagram", 2950.00, "Active", today - timedelta(days=3), today + timedelta(days=14), "1x Carousel + 3x IG Stories"),
                ("Cloudflare", "Workers AI Edge Inference Tutorial", "YouTube", 7800.00, "Proposed", today + timedelta(days=5), today + timedelta(days=25), "1x Deep-Dive Video + X Thread"),
                ("Postman", "API Governance Newsletter & Thread", "LinkedIn", 3800.00, "Paid", today - timedelta(days=20), today - timedelta(days=8), "1x LinkedIn Article + 1x X Thread"),
            ]
            for brand, title, plat, val, st, s_d, e_d, deliv in deals_samples:
                db.add(SponsorshipDeal(
                    creator_id=creator_user.id,
                    brand_name=brand,
                    campaign_title=title,
                    platform=plat,
                    deal_value=val,
                    status=st,
                    start_date=s_d,
                    end_date=e_d,
                    deliverables=deliv,
                ))
            db.commit()
            print(f"[OK] Seeded {len(deals_samples)} sponsorship deals.")

        existing_rules_count = db.query(AlertRule).filter(AlertRule.user_id == creator_user.id).count()
        if existing_rules_count == 0:
            rules_samples = [
                ("engagement_rate", 6.50, "above", True),
                ("views", 500000.00, "above", True),
                ("followers", 1000000.00, "above", True),
                ("revenue", 10000.00, "above", True),
            ]
            for metric, thresh, cond, active in rules_samples:
                db.add(AlertRule(
                    user_id=creator_user.id,
                    metric=metric,
                    threshold_value=thresh,
                    condition=cond,
                    is_active=active,
                ))
            db.commit()
            print(f"[OK] Seeded {len(rules_samples)} KPI alert rules.")

        existing_notif_count = db.query(Notification).filter(Notification.user_id == creator_user.id).count()
        if existing_notif_count == 0:
            notifs_samples = [
                ("performance", "Performance Alert: 30-Day Views Milestone", "Cross-platform views crossed 10.1M over the past 30 days (+18.6% growth velocity).", "success", False, 1),
                ("engagement", "Engagement Spike on YouTube & TikTok", "Average engagement rate climbed to 8.06%, exceeding your 6.50% alert rule threshold.", "success", False, 3),
                ("revenue", "Revenue Alert: Sponsorship Payout Settled", "Vercel campaign ($6,500.00) marked as Paid, bringing 30-day revenue to $24,600+.", "info", False, 8),
                ("weekly_report", "Weekly Analytics Report Ready", "Your automated weekly summary across 6 connected platforms is ready for PDF/Excel export.", "info", True, 24),
            ]
            for cat, title, msg, sev, read_flag, hrs_ago in notifs_samples:
                db.add(Notification(
                    user_id=creator_user.id,
                    category=cat,
                    title=title,
                    message=msg,
                    severity=sev,
                    is_read=read_flag,
                    created_at=datetime.now(timezone.utc) - timedelta(hours=hrs_ago),
                ))
            db.commit()
            print(f"[OK] Seeded {len(notifs_samples)} notifications.")

        existing_hist_count = db.query(ReportHistory).filter(ReportHistory.user_id == creator_user.id).count()
        if existing_hist_count == 0:
            db.add(ReportHistory(
                user_id=creator_user.id,
                report_type="analytics",
                format="pdf",
                platform="All",
                date_range="30d",
                filename="creatoriq_analytics_all_30d_initial.pdf",
            ))
            db.add(ReportHistory(
                user_id=creator_user.id,
                report_type="revenue",
                format="xlsx",
                platform="All",
                date_range="30d",
                filename="creatoriq_revenue_all_30d_initial.xlsx",
            ))
            db.add(ReportSchedule(
                user_id=creator_user.id,
                report_type="analytics",
                format="pdf",
                platform="All",
                frequency="weekly",
                is_enabled=True,
            ))
            db.commit()
            print("[OK] Seeded initial report history and schedule.")

        # 8. Reset Redis caches
        try:
            for r in ["7d", "30d", "90d"]:
                redis_client.delete(
                    f"creatoriq:cache:dashboard:overview:{creator_user.id}:All:{r}",
                    f"creatoriq:cache:dashboard:trends:{creator_user.id}:All:{r}",
                    f"creatoriq:cache:dashboard:breakdown:{creator_user.id}:{r}",
                    f"creatoriq:cache:content:overview:{creator_user.id}:All:{r}"
                )
            print("[OK] Redis caches cleared.")
        except Exception as e:
            print(f"[INFO] Cache purge notice: {e}")

        print("========================================")
        print("[SUCCESS] Milestone 3 Seeding Completed Successfully!")
        print("========================================")

    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
