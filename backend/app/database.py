import datetime
import uuid
from typing import Dict, List, Any

# In-memory realistic database for CreatorIQ
class Database:
    def __init__(self):
        self.users: Dict[str, Dict[str, Any]] = {
            "creator@creatoriq.io": {
                "id": "usr_001",
                "email": "creator@creatoriq.io",
                "password_hash": "$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW", # hashed 'password123'
                "username": "KaiZenVibes",
                "role": "Creator",
                "channel_name": "Kai Zen Digital",
                "avatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
                "bio": "Building the future of shortform storytelling & AI culture ⚡",
                "joined_at": "2024-01-15",
                "tier": "Pro Superstar 🌟"
            },
            "agency@creatoriq.io": {
                "id": "usr_002",
                "email": "agency@creatoriq.io",
                "password_hash": "$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW",
                "username": "NovaTalentGroup",
                "role": "Agency",
                "channel_name": "Nova Talent Agency",
                "avatar": "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
                "bio": "Managing top 1% Gen-Z creators with over 150M+ combined reach 💼",
                "joined_at": "2023-11-01",
                "tier": "Enterprise Agency 🚀"
            },
            "marketing@creatoriq.io": {
                "id": "usr_003",
                "email": "marketing@creatoriq.io",
                "password_hash": "$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW",
                "username": "GlowBrandStrat",
                "role": "Marketing Team",
                "channel_name": "HypeWave Brands",
                "avatar": "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&auto=format&fit=crop&q=80",
                "bio": "Deploying $2.4M in creator sponsorships & viral product drops 🛍️",
                "joined_at": "2024-02-20",
                "tier": "Brand Partner 🔥"
            },
            "admin@creatoriq.io": {
                "id": "usr_004",
                "email": "admin@creatoriq.io",
                "password_hash": "$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW",
                "username": "SysGodAdmin",
                "role": "Administrator",
                "channel_name": "CreatorIQ Command",
                "avatar": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&auto=format&fit=crop&q=80",
                "bio": "Full infrastructure control, API sync gateways & security audit 🛡️",
                "joined_at": "2023-01-01",
                "tier": "Super Admin 👑"
            }
        }

        self.platforms: List[Dict[str, Any]] = [
            {
                "platform": "YouTube",
                "connected": True,
                "handle": "@KaiZenStudio",
                "avatar_url": "https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=100&auto=format&fit=crop&q=80",
                "followers_count": 845200,
                "growth_rate_30d": "+14.8%",
                "last_synced": "12 mins ago",
                "sync_frequency": "Every 15 mins",
                "api_health": "Optimal",
                "accent_color": "#FF0000"
            },
            {
                "platform": "Instagram",
                "connected": True,
                "handle": "@kai_zen_official",
                "avatar_url": "https://images.unsplash.com/photo-1611262588024-d12430b98920?w=100&auto=format&fit=crop&q=80",
                "followers_count": 1284000,
                "growth_rate_30d": "+22.4%",
                "last_synced": "5 mins ago",
                "sync_frequency": "Every 10 mins",
                "api_health": "Optimal",
                "accent_color": "#E1306C"
            },
            {
                "platform": "TikTok",
                "connected": True,
                "handle": "@kaizen_vibes",
                "avatar_url": "https://images.unsplash.com/photo-1596526131083-e8c633c948d2?w=100&auto=format&fit=crop&q=80",
                "followers_count": 2150000,
                "growth_rate_30d": "+34.1%",
                "last_synced": "Just now",
                "sync_frequency": "Real-time Push",
                "api_health": "Optimal",
                "accent_color": "#00F2FE"
            },
            {
                "platform": "X (Twitter)",
                "connected": True,
                "handle": "@kaizen_eth",
                "avatar_url": "https://images.unsplash.com/photo-1611605698335-8b1569810432?w=100&auto=format&fit=crop&q=80",
                "followers_count": 312500,
                "growth_rate_30d": "+9.6%",
                "last_synced": "28 mins ago",
                "sync_frequency": "Hourly",
                "api_health": "Optimal",
                "accent_color": "#1DA1F2"
            },
            {
                "platform": "LinkedIn",
                "connected": True,
                "handle": "Kai Zen",
                "avatar_url": "https://images.unsplash.com/photo-1611944212129-29977ae1398c?w=100&auto=format&fit=crop&q=80",
                "followers_count": 94800,
                "growth_rate_30d": "+18.2%",
                "last_synced": "1 hour ago",
                "sync_frequency": "Daily",
                "api_health": "Optimal",
                "accent_color": "#0077B5"
            },
            {
                "platform": "Facebook",
                "connected": False,
                "handle": "Not Connected",
                "avatar_url": "https://images.unsplash.com/photo-1611162616475-46b635cb6868?w=100&auto=format&fit=crop&q=80",
                "followers_count": 0,
                "growth_rate_30d": "0%",
                "last_synced": "Never",
                "sync_frequency": "Paused",
                "api_health": "Disconnected",
                "accent_color": "#1877F2"
            }
        ]

        self.contents: List[Dict[str, Any]] = [
            {
                "id": "cnt_001",
                "title": "I Lived on $1 AI Gadgets for 7 Days (Actually Insane)",
                "platform": "YouTube",
                "content_type": "Video",
                "url": "https://youtube.com/watch?v=sample1",
                "thumbnail": "https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&auto=format&fit=crop&q=80",
                "published_at": "2026-11-20T14:30:00Z",
                "metrics": {
                    "views": 1845200,
                    "likes": 142800,
                    "comments": 8920,
                    "shares": 34100,
                    "saves": 19400,
                    "watch_time_hours": 24890.5,
                    "reach": 2420000,
                    "engagement_rate": 8.7
                },
                "status": "Viral",
                "hook_score": 98,
                "hashtags": ["#AI", "#TechExperiment", "#Gadgets", "#FutureLife"]
            },
            {
                "id": "cnt_002",
                "title": "POV: You discover the aesthetic cafe hidden in Tokyo ☕🌸",
                "platform": "TikTok",
                "content_type": "Short",
                "url": "https://tiktok.com/@kaizen_vibes/video/sample2",
                "thumbnail": "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=600&auto=format&fit=crop&q=80",
                "published_at": "2026-11-22T18:15:00Z",
                "metrics": {
                    "views": 3920000,
                    "likes": 482000,
                    "comments": 14500,
                    "shares": 98300,
                    "saves": 154000,
                    "watch_time_hours": 31200.0,
                    "reach": 4600000,
                    "engagement_rate": 14.2
                },
                "status": "Viral",
                "hook_score": 96,
                "hashtags": ["#TokyoVibes", "#Aesthetic", "#GenZTravel", "#POV"]
            },
            {
                "id": "cnt_003",
                "title": "Clean Desk Setup 2026: Cyberpunk meets Minimalist Studio ⚡",
                "platform": "Instagram",
                "content_type": "Reel",
                "url": "https://instagram.com/reel/sample3",
                "thumbnail": "https://images.unsplash.com/photo-1593062096033-9a26b09da705?w=600&auto=format&fit=crop&q=80",
                "published_at": "2026-11-21T11:00:00Z",
                "metrics": {
                    "views": 890400,
                    "likes": 92300,
                    "comments": 3420,
                    "shares": 18200,
                    "saves": 42100,
                    "watch_time_hours": 7450.2,
                    "reach": 1150000,
                    "engagement_rate": 11.8
                },
                "status": "Trending",
                "hook_score": 91,
                "hashtags": ["#DeskSetup", "#CyberpunkAesthetics", "#WorkspaceGoals", "#TechLover"]
            },
            {
                "id": "cnt_004",
                "title": "Why 99% of creators will be replaced by AI agents (unless you do this)",
                "platform": "X (Twitter)",
                "content_type": "Thread",
                "url": "https://x.com/kaizen_eth/status/sample4",
                "thumbnail": "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
                "published_at": "2026-11-19T09:45:00Z",
                "metrics": {
                    "views": 642000,
                    "likes": 28400,
                    "comments": 2180,
                    "shares": 9400,
                    "saves": 14800,
                    "watch_time_hours": 1200.0,
                    "reach": 780000,
                    "engagement_rate": 6.8
                },
                "status": "Trending",
                "hook_score": 88,
                "hashtags": ["#CreatorEconomy", "#AIRevolution", "#BuildInPublic", "#Trends"]
            },
            {
                "id": "cnt_005",
                "title": "How we scaled our Creator Agency to $1.2M ARR using organic TikTok & Reels",
                "platform": "LinkedIn",
                "content_type": "Post",
                "url": "https://linkedin.com/feed/update/sample5",
                "thumbnail": "https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=600&auto=format&fit=crop&q=80",
                "published_at": "2026-11-18T13:20:00Z",
                "metrics": {
                    "views": 189000,
                    "likes": 12400,
                    "comments": 940,
                    "shares": 1600,
                    "saves": 3800,
                    "watch_time_hours": 890.0,
                    "reach": 230000,
                    "engagement_rate": 8.1
                },
                "status": "Steady",
                "hook_score": 85,
                "hashtags": ["#Startups", "#CreatorEconomy", "#MarketingStrategy", "#Founders"]
            },
            {
                "id": "cnt_006",
                "title": "Midnight Coding Live Stream: Building an AI TikTok Editor in 3 Hours",
                "platform": "YouTube",
                "content_type": "Video",
                "url": "https://youtube.com/watch?v=sample6",
                "thumbnail": "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop&q=80",
                "published_at": "2026-11-15T22:00:00Z",
                "metrics": {
                    "views": 312000,
                    "likes": 26800,
                    "comments": 1950,
                    "shares": 3400,
                    "saves": 8200,
                    "watch_time_hours": 14200.0,
                    "reach": 420000,
                    "engagement_rate": 7.4
                },
                "status": "Steady",
                "hook_score": 82,
                "hashtags": ["#Coding", "#LiveStream", "#WebDev", "#FastAPI"]
            }
        ]

        self.sponsorship_deals: List[Dict[str, Any]] = [
            {
                "id": "deal_001",
                "brand_name": "NordVPN Cyber",
                "campaign_title": "Q4 Privacy & Streamer Shield Drop",
                "platform": "YouTube",
                "deal_value": 150000.0,
                "status": "Payment Received",
                "deliverables": "60s Dedicated Integration + Pinned Comment",
                "due_date": "2026-11-15",
                "payout_date": "2026-11-22",
                "genz_roi": "4.2x ROI 🔥",
                "source": "Sponsorships"
            },
            {
                "id": "deal_002",
                "brand_name": "Sony Audio / WH-1000XM6",
                "campaign_title": "Aesthetic Studio Beats & Noise Cancelling",
                "platform": "TikTok",
                "deal_value": 195000.0,
                "status": "Content Live",
                "deliverables": "2x TikTok Reels + Bio Link for 14 Days",
                "due_date": "2026-11-20",
                "payout_date": "2026-12-05",
                "genz_roi": "5.6x Viral Boom 🚀",
                "source": "Brand Collaborations"
            },
            {
                "id": "deal_003",
                "brand_name": "Notion AI Creator Pack",
                "campaign_title": "Second Brain for Shortform Creators",
                "platform": "YouTube",
                "deal_value": 98000.0,
                "status": "Contract Signed",
                "deliverables": "Dedicated Video + Community Post",
                "due_date": "2026-12-02",
                "payout_date": "2026-12-20",
                "genz_roi": "3.8x Expected ROI 📈",
                "source": "Sponsorships"
            },
            {
                "id": "deal_004",
                "brand_name": "Gymshark Apex Energy",
                "campaign_title": "Night Owl Creator Workout Routine",
                "platform": "Instagram",
                "deal_value": 75000.0,
                "status": "In Discussion",
                "deliverables": "3x Instagram Stories + 1x Carousel",
                "due_date": "2026-12-10",
                "payout_date": "2026-12-30",
                "genz_roi": "2.9x Projected 💅",
                "source": "Brand Collaborations"
            },
            {
                "id": "deal_005",
                "brand_name": "Substack & Patreon Pro",
                "campaign_title": "Inner Circle VIP Membership Pass",
                "platform": "X (Twitter)",
                "deal_value": 65000.0,
                "status": "Payment Received",
                "deliverables": "Monthly Member Discord + Early Access",
                "due_date": "2026-11-01",
                "payout_date": "2026-11-05",
                "genz_roi": "6.1x Recurring 💸",
                "source": "Subscription Revenue"
            }
        ]

        self.revenue_sources_breakdown = {
            "Sponsorships": 350000.0,
            "Ad Revenue": 225000.0,
            "Affiliate Marketing": 115000.0,
            "Brand Collaborations": 275000.0,
            "Subscription Revenue": 95000.0
        }

        self.audience_demographics = {
            "age_distribution": [
                {"range": "13-17", "percentage": 14, "label": "Early Gen-Z (Teens)"},
                {"range": "18-24", "percentage": 48, "label": "Core Gen-Z (College/Early Career)"},
                {"range": "25-34", "percentage": 26, "label": "Zillennials & Young Pros"},
                {"range": "35-44", "percentage": 9, "label": "Millennial Digital Natives"},
                {"range": "45+", "percentage": 3, "label": "Mature Explorers"}
            ],
            "gender_distribution": [
                {"gender": "Female", "percentage": 46},
                {"gender": "Male", "percentage": 49},
                {"gender": "Non-Binary / Other", "percentage": 5}
            ],
            "geographic_locations": [
                {"country": "United States", "code": "US", "percentage": 38, "flag": "🇺🇸"},
                {"country": "United Kingdom", "code": "GB", "percentage": 14, "flag": "🇬🇧"},
                {"country": "India", "code": "IN", "percentage": 16, "flag": "🇮🇳"},
                {"country": "Canada", "code": "CA", "percentage": 9, "flag": "🇨🇦"},
                {"country": "Germany", "code": "DE", "percentage": 7, "flag": "🇩🇪"},
                {"country": "Japan & Korea", "code": "JP", "percentage": 6, "flag": "🇯🇵"},
                {"country": "Other (Global)", "code": "GL", "percentage": 10, "flag": "🌐"}
            ],
            "device_usage": [
                {"device": "Mobile Phone (iOS/Android)", "percentage": 78},
                {"device": "Desktop / Mac", "percentage": 14},
                {"device": "Tablet / iPad", "percentage": 6},
                {"device": "Smart TV & Consoles", "percentage": 2}
            ],
            "active_hours_peak": {
                "best_posting_day": "Thursday & Sunday",
                "golden_hour_utc": "18:00 - 22:00 UTC",
                "heat_matrix": [
                    {"day": "Mon", "hours": [12, 18, 45, 62, 85, 92, 70, 40]},
                    {"day": "Tue", "hours": [14, 22, 50, 70, 88, 94, 75, 42]},
                    {"day": "Wed", "hours": [18, 25, 55, 78, 92, 97, 80, 48]},
                    {"day": "Thu", "hours": [20, 30, 65, 88, 98, 100, 85, 55]},
                    {"day": "Fri", "hours": [24, 35, 70, 90, 95, 96, 90, 68]},
                    {"day": "Sat", "hours": [30, 45, 80, 95, 92, 90, 88, 75]},
                    {"day": "Sun", "hours": [35, 50, 85, 99, 97, 95, 92, 80]}
                ]
            }
        }

        self.trending_hashtags = [
            {"tag": "#AIRevolution", "viral_score": 99, "velocity": "+142% ⚡", "posts_count": "1.4M", "category": "Tech & AI"},
            {"tag": "#AestheticDesk", "viral_score": 94, "velocity": "+88% ✨", "posts_count": "890K", "category": "Lifestyle"},
            {"tag": "#POV", "viral_score": 96, "velocity": "+110% 🔥", "posts_count": "8.2M", "category": "Shortform"},
            {"tag": "#TokyoVibes", "viral_score": 91, "velocity": "+76% 🌸", "posts_count": "640K", "category": "Travel"},
            {"tag": "#CreatorEconomy", "viral_score": 89, "velocity": "+65% 💼", "posts_count": "450K", "category": "Business"},
            {"tag": "#CleanFitCheck", "viral_score": 87, "velocity": "+54% 💅", "posts_count": "1.1M", "category": "Fashion"}
        ]

        self.notifications: List[Dict[str, Any]] = []

db = Database()
