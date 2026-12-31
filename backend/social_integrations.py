
from datetime import datetime, timezone


def get_demo_analytics(platform, username):
    """
    Generate simulated social media analytics.
    These are demo records, not live platform API data.
    """

    demo_data = {
        "instagram": [
            {
                "post_id": "DEMO_IG_001",
                "title": "Instagram Creator Update",
                "views": 15000,
                "likes": 1800,
                "comments": 160,
                "shares": 120,
                "reach": 12500,
                "impressions": 17000
            },
            {
                "post_id": "DEMO_IG_002",
                "title": "Instagram Behind the Scenes",
                "views": 11000,
                "likes": 1300,
                "comments": 120,
                "shares": 90,
                "reach": 9000,
                "impressions": 13000
            }
        ],

        "youtube": [
            {
                "post_id": "DEMO_YT_001",
                "title": "YouTube Creator Video",
                "views": 25000,
                "likes": 2200,
                "comments": 240,
                "shares": 180,
                "reach": 21000,
                "impressions": 29000
            }
        ],

        "tiktok": [
            {
                "post_id": "DEMO_TT_001",
                "title": "TikTok Trending Video",
                "views": 32000,
                "likes": 4200,
                "comments": 350,
                "shares": 500,
                "reach": 28000,
                "impressions": 36000
            }
        ],

        "facebook": [
            {
                "post_id": "DEMO_FB_001",
                "title": "Facebook Creator Post",
                "views": 18000,
                "likes": 2100,
                "comments": 180,
                "shares": 120,
                "reach": 15000,
                "impressions": 21000
            }
        ],

        "x": [
            {
                "post_id": "DEMO_X_001",
                "title": "X Creator Update",
                "views": 12000,
                "likes": 1500,
                "comments": 140,
                "shares": 200,
                "reach": 10000,
                "impressions": 14500
            }
        ],

        "linkedin": [
            {
                "post_id": "DEMO_LI_001",
                "title": "LinkedIn Professional Update",
                "views": 9000,
                "likes": 1100,
                "comments": 95,
                "shares": 85,
                "reach": 7500,
                "impressions": 11000
            }
        ],

        "snapchat": [
            {
                "post_id": "DEMO_SC_001",
                "title": "Snapchat Creator Story",
                "views": 14000,
                "likes": 1600,
                "comments": 130,
                "shares": 100,
                "reach": 12000,
                "impressions": 16000
            }
        ]
    }

    posts = demo_data.get(platform, [])

    return [
        {
            "platform_post_id": post["post_id"],
            "content_title": post["title"],
            "content_type": "video",
            "published_at": datetime.now(timezone.utc),
            "views": post["views"],
            "likes": post["likes"],
            "comments": post["comments"],
            "shares": post["shares"],
            "reach": post["reach"],
            "impressions": post["impressions"],
            "username": username,
            "data_source": "demo"
        }
        for post in posts
    ]
