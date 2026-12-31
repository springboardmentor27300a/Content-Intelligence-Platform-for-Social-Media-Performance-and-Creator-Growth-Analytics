import re
from collections import defaultdict
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.analytics import ContentPost, AudienceSegment, AudienceActivity, SocialConnection
from app.core.config import settings


def build_analytics(db: Session, user_id: int):
    all_posts = db.query(ContentPost).filter(ContentPost.user_id == user_id, ContentPost.platform.in_(["youtube","instagram","facebook"])).all()
    live_posts = [p for p in all_posts if p.source == "live"]
    # Demo/seed records are never mixed into creator analytics. Only API-synced rows count.
    posts = live_posts

    connections = db.query(SocialConnection).filter(SocialConnection.user_id == user_id, SocialConnection.platform.in_(["youtube","instagram","facebook"])).all()
    # Account audience totals come from each connected platform's own account-level metric.
    follower_connections = [c for c in connections if getattr(c, "followers_available", True) and c.connection_status == "connected" and c.last_synced_at]
    followers = sum(int(getattr(c, "followers_count", 0) or c.channel_subscribers or 0) for c in follower_connections)

    all_segments = db.query(AudienceSegment).filter(AudienceSegment.user_id == user_id).all()
    live_segments = [s for s in all_segments if s.source == "live"]
    segments = live_segments
    all_activity = db.query(AudienceActivity).filter(AudienceActivity.user_id == user_id).all()
    live_activity = [a for a in all_activity if a.source == "live"]
    activity = live_activity

    total = lambda key: sum(int(getattr(p, key, 0) or 0) for p in posts)
    views, likes, comments, shares, saves = (total(k) for k in ("views", "likes", "comments", "shares", "saves"))
    impressions, reach, unique_viewers = total("impressions"), total("reach"), total("unique_viewers")
    engagements = likes + comments + shares + saves
    # Views are a valid denominator for a view-based engagement rate, but are not silently called reach.
    engagement_denominator = reach or views
    engagement_rate = (engagements / engagement_denominator * 100) if engagement_denominator else None
    follower_engagement_rate = (engagements / len(posts) / followers * 100) if followers and posts else None
    # Per-post reach is additive and may count the same person more than once.
    # Use average reach per post for a meaningful follower-relative percentage.
    posts_with_reach = [p for p in posts if p.reach_available]
    average_post_reach_rate = (sum(int(p.reach or 0) for p in posts_with_reach) / len(posts_with_reach) / followers * 100) if followers and posts_with_reach else None

    by_type = defaultdict(lambda: {"views": 0, "engagements": 0, "posts": 0})
    by_platform = defaultdict(lambda: {"views": 0, "likes": 0, "comments": 0, "shares": 0, "posts": 0})
    for p in posts:
        t = by_type[p.content_type]
        t["views"] += p.views or 0
        t["engagements"] += (p.likes or 0) + (p.comments or 0) + (p.shares or 0) + (p.saves or 0)
        t["posts"] += 1
        q = by_platform[p.platform]
        for key in ("views", "likes", "comments", "shares"):
            q[key] += int(getattr(p, key) or 0)
        q["posts"] += 1

    countries, ages, genders = defaultdict(int), defaultdict(int), defaultdict(int)
    for segment in segments:
        value = float(segment.audience_value if segment.audience_value is not None else (segment.audience_count or 0))
        if segment.country and segment.country.lower() not in {"unknown", "not available"}:
            countries[segment.country] += value
        if segment.age_group and segment.age_group.lower() not in {"unknown", "not available"}:
            ages[segment.age_group] += value
        if segment.gender and segment.gender.lower() not in {"unknown", "not available"}:
            genders[segment.gender] += value
    hours = defaultdict(int)
    for item in activity:
        hours[item.hour] += item.active_audience or 0

    hashtags = defaultdict(lambda: {"views": 0, "engagements": 0, "posts": 0})
    for post in posts:
        for tag in set(re.findall(r"(?<!\w)#[\w]+", post.hashtags or post.title or "", flags=re.UNICODE)):
            tag = tag.lower()
            hashtags[tag]["views"] += post.views or 0
            hashtags[tag]["engagements"] += (post.likes or 0) + (post.comments or 0) + (post.shares or 0) + (post.saves or 0)
            hashtags[tag]["posts"] += 1

    monthly = defaultdict(lambda: {"views": 0, "likes": 0, "comments": 0, "shares": 0, "followers": None})
    for post in posts:
        if post.published_at:
            month_key = post.published_at.strftime("%Y-%m")
            for key in ("views", "likes", "comments", "shares"):
                monthly[month_key][key] += int(getattr(post, key) or 0)
    # Attach the latest account follower total to the current month for an actual account-level trend point.
    if follower_connections and monthly:
        month_key = max(monthly)
        monthly[month_key]["followers"] = followers
    keys = sorted(monthly)[-8:]
    growth = [{"month": datetime.strptime(k, "%Y-%m").strftime("%b %Y"), **monthly[k], "kind": "actual"} for k in keys]
    forecast = []
    if len(keys) >= 2:
        last, previous = monthly[keys[-1]], monthly[keys[-2]]
        for step in range(1, 4):
            row = {"month": f"+{step} month", "kind": "forecast"}
            for metric in ("views", "likes", "comments", "shares"):
                delta = last[metric] - previous[metric]
                row[metric] = max(0, round(last[metric] + delta * step))
            forecast.append(row)

    account_summaries = []
    for c in connections:
        posts_for_account = [p for p in posts if p.platform == c.platform]
        if c.platform == "youtube":
            stats = [
                {"label": "Subscribers", "value": int(c.channel_subscribers or c.followers_count or 0) if getattr(c, "followers_available", True) else None},
                {"label": "Channel views", "value": int(c.channel_total_views or c.account_views_count or 0)},
                {"label": "Videos", "value": int(c.channel_video_count or c.media_count or 0)},
                {"label": "Recent videos fetched", "value": len(posts_for_account)},
            ]
        elif c.platform == "instagram":
            stats = [
                {"label": "Followers", "value": int(c.followers_count or 0) if getattr(c, "followers_available", True) else None},
                {"label": "Published media", "value": int(c.media_count or 0)},
                {"label": "Recent media fetched", "value": len(posts_for_account)},
            ]
        else:
            stats = [
                {"label": "Page followers", "value": int(c.followers_count or 0) if getattr(c, "followers_available", True) else None},
                {"label": "Posts in recent fetch", "value": int(c.media_count or 0)},
                {"label": "Recent posts fetched", "value": len(posts_for_account)},
            ]
        account_summaries.append({"id": c.id, "platform": c.platform, "account_name": c.account_name,
            "external_account_id": c.external_account_id, "status": c.connection_status,
            "last_synced_at": c.last_synced_at, "followers_count": int(c.followers_count or c.channel_subscribers or 0) if getattr(c, "followers_available", True) else None,
            "channel_subscribers": int(c.channel_subscribers or 0), "channel_total_views": int(c.channel_total_views or 0),
            "channel_video_count": int(c.channel_video_count or 0), "account_stats": stats,
            "post_count": len(posts_for_account), "data_source": "live" if c.last_synced_at and c.connection_status == "connected" else ("stale" if c.last_synced_at else "unavailable")})

    segment_source = "live" if live_segments else "unavailable"
    activity_source = "live" if live_activity else "unavailable"
    top_country = max(countries.items(), key=lambda x: x[1]) if countries else None
    top_age = max(ages.items(), key=lambda x: x[1]) if ages else None
    top_gender = max(genders.items(), key=lambda x: x[1]) if genders else None
    peak_hour = max(hours.items(), key=lambda x: x[1]) if hours else None

    metric_availability = {
        "views": any(p.platform == "youtube" or (p.views or 0) > 0 for p in posts),
        "likes": bool(posts),
        "comments": bool(posts),
        "shares": any(p.shares_available for p in posts),
        "saves": any(p.saves_available for p in posts),
        "impressions": any(p.impressions_available for p in posts),
        "reach": any(p.reach_available for p in posts),
        "unique_viewers": any(p.unique_viewers_available for p in posts),
        "watch_time_hours": any(p.watch_time_available for p in posts),
        "followers": bool(follower_connections),
    }

    return {
        "metric_availability": metric_availability,
        "source_summary": "Live API data" if live_posts or any(c.last_synced_at for c in connections) else "Waiting for sync",
        "metrics": {"posts": len(posts), "views": views, "likes": likes, "comments": comments, "shares": shares,
            "saves": saves, "impressions": impressions, "reach": reach, "unique_viewers": unique_viewers,
            "watch_time_hours": round(total("watch_time_seconds") / 3600, 1), "followers": followers,
            "engagement_rate": round(engagement_rate, 2) if engagement_rate is not None else None,
            "engagement_rate_basis": "reach" if reach else ("views" if views else "unavailable"),
            "follower_engagement_rate": round(follower_engagement_rate, 2) if follower_engagement_rate is not None else None,
            "follower_engagement_rate_definition": "Average engagements per tracked post / combined followers × 100",
            "reach_rate": round(average_post_reach_rate, 2) if average_post_reach_rate is not None else None,
            "reach_rate_definition": "Average reach per post with a returned reach metric / combined connected followers × 100",
            "reach_rate_basis": "average post reach / followers"},
        "content_types": [{"type": k, **v} for k, v in by_type.items()],
        "platforms": [{"platform": k, **v} for k, v in by_platform.items()],
        "countries": [{"country": k, "audience": round(v, 2), "unit": "views"} for k, v in sorted(countries.items(), key=lambda x: x[1], reverse=True)],
        "age_groups": [{"age_group": k, "audience": round(v, 2), "unit": "percent"} for k, v in ages.items()],
        "genders": [{"gender": k, "audience": round(v, 2), "unit": "percent"} for k, v in genders.items()],
        "active_hours": [{"hour": k, "active_audience": v, "unit": "views"} for k, v in sorted(hours.items())],
        "audience_data_available": bool(segments or activity),
        "audience_source": segment_source if segments else activity_source,
        "audience_segments_source": segment_source, "audience_activity_source": activity_source,
        "audience_summary": {"total_profiled_audience": sum((x.audience_count or 0) for x in segments if (x.metric_unit or "people") == "people"),
            "total_country_views": round(sum(countries.values()), 2),
            "top_country": {"name": top_country[0], "count": round(top_country[1], 2), "unit": "views"} if top_country else None,
            "largest_age_group": {"name": top_age[0], "count": round(top_age[1], 2), "unit": "percent"} if top_age else None,
            "largest_gender_group": {"name": top_gender[0], "count": round(top_gender[1], 2), "unit": "percent"} if top_gender else None,
            "peak_hour": {"hour": peak_hour[0], "active_audience": peak_hour[1], "unit": "views"} if peak_hour else None},
        "audience_message": "YouTube country, age and gender reports require owner-authorized YouTube Analytics access. The YouTube Analytics API does not provide an hour-of-day audience activity dimension, so hourly activity remains unavailable rather than being estimated from daily views. Meta audience insights depend on professional account/Page eligibility and granted permissions. Missing reports are never replaced with demo values.",
        "hashtags": [{"hashtag": k, **v, "engagement_rate": round(v["engagements"] / v["views"] * 100, 2) if v["views"] else 0}
            for k, v in sorted(hashtags.items(), key=lambda x: x[1]["views"], reverse=True)],
        "growth": growth, "forecast": forecast, "accounts": account_summaries,
        "notes": ["Engagement rate uses reach when returned, otherwise views; the basis is identified in the response.",
            "Unavailable impressions, unique viewers, saves, reach and audience demographics remain unavailable until the platform API returns them."]
    }
