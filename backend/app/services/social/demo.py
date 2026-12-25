"""Deterministic DEMO data generator. Produces fictional metrics - NOT real platform data."""
import random
from datetime import datetime, timedelta
from app.services.social.base import FetchResult

BASE = {  # starting followers, avg views per post, engagement bias
    "YouTube": (48200, 21000, 0.9), "Instagram": (36500, 14500, 1.2), "TikTok": (61800, 38000, 1.4),
    "Facebook": (22400, 7800, 0.7), "LinkedIn": (9600, 2600, 0.8),
}
TYPES = {"YouTube": ["Video", "Short", "Live"], "Instagram": ["Reel", "Carousel", "Photo", "Story"],
         "TikTok": ["Video", "Video", "Duet"], "Facebook": ["Video", "Photo", "Link"], "LinkedIn": ["Article", "Post", "Poll"]}
TOPICS = ["Product launch", "Behind the scenes", "Creator tips", "Community Q&A", "Weekly update", "Tutorial",
          "Collab highlight", "Gear review", "Day in the life", "Growth lessons", "Trend reaction", "Studio tour"]
AGE = ["13-17", "18-24", "25-34", "35-44", "45-54", "55+"]


def _norm(d: dict) -> dict:
    t = sum(d.values()) or 1
    return {k: round(v / t * 100, 1) for k, v in d.items()}


def generate(user_id: int, platform: str, handle: str, days: int = 90) -> FetchResult:
    rng = random.Random(f"creatoriq-demo-{user_id}-{platform}")
    start_followers, avg_views, eng_bias = BASE.get(platform, (10000, 5000, 1.0))
    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)

    # follower history (daily random walk with upward drift)
    followers, daily, f = 0, [], int(start_followers * 0.82)
    for i in range(days, -1, -1):
        f += max(0, int(rng.gauss(start_followers * 0.0024, start_followers * 0.0012)))
        daily.append({"day": today - timedelta(days=i), "followers": f,
                      "impressions": int(avg_views * rng.uniform(1.4, 2.6))})
    followers = f

    posts, d = [], 1
    n = 0
    while d < days and n < 40:
        d += rng.randint(1, 3)
        pub = today - timedelta(days=days - d) + timedelta(hours=rng.choice([9, 12, 15, 18, 19, 20, 21]))
        if pub > datetime.utcnow():
            continue
        ptype = rng.choice(TYPES[platform])
        growth = 1 + (d / days) * 0.35                       # newer content performs a little better
        views = int(avg_views * rng.lognormvariate(0, 0.45) * growth)
        rate = max(1.5, rng.gauss(7.5 * eng_bias, 2.2)) / 100
        inter = int(views * rate)
        likes = int(inter * rng.uniform(0.72, 0.84))
        comments = int(inter * rng.uniform(0.06, 0.12))
        shares = int(inter * rng.uniform(0.04, 0.10))
        saves = max(0, inter - likes - comments - shares) if platform in ("Instagram", "TikTok", "LinkedIn") else None
        posts.append({
            "external_id": f"demo-{platform.lower()}-{n}", "title": f"{rng.choice(TOPICS)} #{n + 1}",
            "post_type": ptype, "published_at": pub, "views": views, "likes": likes, "comments": comments,
            "shares": shares, "saves": saves,
            "watch_time_minutes": round(views * rng.uniform(0.6, 4.2), 1) if platform in ("YouTube", "TikTok", "Facebook") else None,
            "reach": int(views * rng.uniform(0.78, 0.95)), "impressions": int(views * rng.uniform(1.05, 1.5)),
        })
        n += 1

    age = _norm({a: w * rng.uniform(0.8, 1.2) for a, w in zip(AGE, [4, 30, 34, 15, 9, 8] if platform != "LinkedIn" else [0.5, 12, 40, 26, 14, 7.5])})
    female = rng.uniform(42, 62)
    gender = {"Female": round(female, 1), "Male": round(97 - female, 1), "Other": 3.0}
    geo = _norm({c: w * rng.uniform(0.8, 1.2) for c, w in zip(["India", "United States", "United Kingdom", "Canada", "Germany", "Other"], [34, 28, 11, 7, 5, 15])})
    mobile = rng.uniform(66, 90) if platform != "LinkedIn" else rng.uniform(48, 62)
    device = {"Mobile": round(mobile, 1), "Desktop": round((100 - mobile) * 0.78, 1), "Tablet": round((100 - mobile) * 0.22, 1)}
    peak = rng.choice([19, 20, 21])
    hours = [max(2, min(100, int(100 * pow(2.718, -((h - peak) ** 2) / 18) + 55 * pow(2.718, -((h - 12) ** 2) / 10) + rng.randint(0, 8)))) for h in range(24)]
    return FetchResult(
        followers=followers, display_name=handle, posts=posts, daily=daily,
        audience={"age": age, "gender": gender, "geo": geo, "device": device, "active_hours": hours},
        notes=["DEMO DATA: generated locally, not fetched from the platform API."],
    )
