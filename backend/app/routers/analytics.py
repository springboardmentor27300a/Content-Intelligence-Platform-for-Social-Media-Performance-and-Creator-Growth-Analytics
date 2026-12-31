from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
import httpx
from app.core.dependencies import require_roles
from app.core.config import settings
from app.db.session import get_db
from app.models.user import User
from app.models.analytics import SocialConnection, ContentPost, AudienceSegment, AudienceActivity
from app.services.analytics import build_analytics

router = APIRouter(prefix="/analytics", tags=["creator IQ Analytics"])

async def youtube_analytics_access_token(client: httpx.AsyncClient):
    """Use a configured access token or exchange a refresh token for a fresh one."""
    if settings.youtube_analytics_access_token:
        return settings.youtube_analytics_access_token
    if settings.youtube_oauth_client_id and settings.youtube_oauth_client_secret and settings.youtube_oauth_refresh_token:
        response = await client.post("https://oauth2.googleapis.com/token", data={
            "client_id": settings.youtube_oauth_client_id,
            "client_secret": settings.youtube_oauth_client_secret,
            "refresh_token": settings.youtube_oauth_refresh_token,
            "grant_type": "refresh_token",
        })
        response.raise_for_status()
        return response.json().get("access_token", "")
    return ""

async def youtube_analytics_report(client: httpx.AsyncClient, token: str, *, start_date: str, end_date: str, metrics: str, dimensions: str, max_results: int = 200):
    """Fetch owner-authorized YouTube Analytics data; requires yt-analytics.readonly and youtube.readonly OAuth scopes."""
    response = await client.get(
        "https://youtubeanalytics.googleapis.com/v2/reports",
        headers={"Authorization": f"Bearer {token}"},
        params={"ids": "channel==MINE", "startDate": start_date, "endDate": end_date,
                "metrics": metrics, "dimensions": dimensions, "sort": f"-{metrics.split(',')[0]}", "maxResults": max_results},
    )
    response.raise_for_status()
    payload = response.json()
    names = [item.get("name") for item in payload.get("columnHeaders", [])]
    return [dict(zip(names, row)) for row in payload.get("rows", [])]

creator = require_roles("creator")

class ConnectRequest(BaseModel):
    platform: str = Field(min_length=2, max_length=30)
    external_account_id: str = Field(min_length=1, max_length=180)
    account_name: str = ""

@router.get("/overview")
def overview(user: User = Depends(creator), db: Session = Depends(get_db)):
    return build_analytics(db, user.id)

@router.get("/content")
def content(user: User = Depends(creator), db: Session = Depends(get_db)):
    rows=db.query(ContentPost).filter(ContentPost.user_id==user.id).order_by(ContentPost.views.desc()).all()
    chosen=[p for p in rows if p.source=="live"]
    return [{"id":p.id,"platform":p.platform,"title":p.title,"content_type":p.content_type,"views":p.views,"likes":p.likes,"comments":p.comments,"shares":p.shares,"saves":p.saves,"reach":p.reach,"impressions":p.impressions,"unique_viewers":p.unique_viewers,"watch_time_seconds":p.watch_time_seconds,"shares_available":bool(p.shares_available),"saves_available":bool(p.saves_available),"impressions_available":bool(p.impressions_available),"reach_available":bool(p.reach_available),"unique_viewers_available":bool(p.unique_viewers_available),"watch_time_available":bool(p.watch_time_available),"source":p.source} for p in chosen]

@router.get("/connections")
def connections(user: User = Depends(creator), db: Session = Depends(get_db)):
    return [item for item in build_analytics(db, user.id).get("accounts", []) if item.get("platform") in {"youtube","instagram","facebook"}]

@router.post("/connections")
def connect(data: ConnectRequest, user: User = Depends(creator), db: Session = Depends(get_db)):
    platform=data.platform.lower().strip()
    if platform not in {"youtube","facebook","instagram"}:
        raise HTTPException(400,"Supported platforms: YouTube, Instagram, and Facebook")
    if platform == "twitter":
        platform = "x"
    row=db.query(SocialConnection).filter_by(user_id=user.id,platform=platform,external_account_id=data.external_account_id.strip()).first()
    if not row:
        row=SocialConnection(user_id=user.id,platform=platform,external_account_id=data.external_account_id.strip(),account_name=data.account_name.strip(),connection_status="configured")
        db.add(row)
    else:
        row.account_name=data.account_name.strip() or row.account_name
    db.commit()
    return {"message":f"{platform.title()} account saved. Add the required API credentials to backend/.env, then run Sync.","platform":platform}

@router.post("/sync")
async def sync_platforms(user: User = Depends(creator), db: Session = Depends(get_db)):
    conns=db.query(SocialConnection).filter(SocialConnection.user_id==user.id, SocialConnection.platform.in_(["youtube","instagram","facebook"])).all()
    if not conns:
        raise HTTPException(400,"Add a platform account first in Connections.")
    results=[]
    async with httpx.AsyncClient(timeout=25) as client:
      for c in conns:
        try:
          fetched=[]
          if c.platform=="youtube":
            # Clear obsolete hourly records: the YouTube Analytics API has no hour dimension.
            db.query(AudienceActivity).filter_by(user_id=user.id, platform="youtube", source="live").delete(synchronize_session=False)
            if not settings.youtube_api_key:
                results.append({"platform":"youtube","status":"not_configured","message":"Set YOUTUBE_API_KEY in backend/.env"})
                continue
            channel_response=await client.get("https://www.googleapis.com/youtube/v3/channels",params={"key":settings.youtube_api_key,"id":c.external_account_id,"part":"snippet,statistics"})
            channel_response.raise_for_status()
            channel_items=channel_response.json().get("items",[])
            if not channel_items:
                raise ValueError("YouTube channel ID was not found or is not accessible to the configured API key.")
            if channel_items:
                channel=channel_items[0]
                c.account_name=channel.get("snippet",{}).get("title") or c.account_name
                channel_stats=channel.get("statistics",{})
                c.followers_available = (not bool(channel_stats.get("hiddenSubscriberCount", False)) and "subscriberCount" in channel_stats)
                c.channel_subscribers=int(channel_stats.get("subscriberCount",0) or 0) if c.followers_available else 0
                c.followers_count=c.channel_subscribers
                c.channel_total_views=int(channel_stats.get("viewCount",0) or 0)
                c.account_views_count=c.channel_total_views
                c.channel_video_count=int(channel_stats.get("videoCount",0) or 0)
                c.media_count=c.channel_video_count
            r=await client.get("https://www.googleapis.com/youtube/v3/search",params={"key":settings.youtube_api_key,"channelId":c.external_account_id,"part":"snippet","type":"video","order":"date","maxResults":20})
            r.raise_for_status()
            items=r.json().get("items",[])
            ids=",".join(x["id"]["videoId"] for x in items if x.get("id",{}).get("videoId"))
            stats={}
            if ids:
              sr=await client.get("https://www.googleapis.com/youtube/v3/videos",params={"key":settings.youtube_api_key,"id":ids,"part":"snippet,statistics,contentDetails"})
              sr.raise_for_status()
              stats={x["id"]:x for x in sr.json().get("items",[])}
            for x in items:
              vid=x.get("id",{}).get("videoId")
              if not vid or vid not in stats: continue
              v=stats[vid]; sn=v.get("snippet",{}); st=v.get("statistics",{})
              fetched.append({"id":vid,"title":sn.get("title","YouTube video"),"type":"video","views":int(st.get("viewCount",0)),"likes":int(st.get("likeCount",0)),"comments":int(st.get("commentCount",0)),"shares":0,"saves":0,"impressions":0,"reach":0,"unique":0,"watch":0,"shares_available":False,"saves_available":False,"impressions_available":False,"reach_available":False,"unique_available":False,"watch_available":False,"published":sn.get("publishedAt")})

            # Public YouTube Data API does not expose shares, unique viewers,
            # impressions, watch time or audience demographics. Pull those only
            # when an owner OAuth token with yt-analytics.readonly is configured.
            try:
                analytics_token = await youtube_analytics_access_token(client)
            except httpx.HTTPStatusError as token_error:
                analytics_token = ""
                results.append({"platform":"youtube","status":"partial","message":f"Public YouTube metrics fetched, but Analytics OAuth refresh failed (HTTP {token_error.response.status_code}). Check the refresh token and yt-analytics.readonly and youtube.readonly scopes."})
            if analytics_token:
                end_day = datetime.now(timezone.utc).date()
                start_day = end_day - timedelta(days=365)
                try:
                    video_rows = await youtube_analytics_report(client, analytics_token, start_date=start_day.isoformat(), end_date=end_day.isoformat(), metrics="views,likes,comments,shares,estimatedMinutesWatched", dimensions="video", max_results=200)
                    by_id = {str(row.get("video")): row for row in video_rows}
                    for item in fetched:
                        report = by_id.get(str(item["id"]))
                        if report:
                            item["views"] = int(report.get("views", item["views"]) or 0)
                            item["likes"] = int(report.get("likes", item["likes"]) or 0)
                            item["comments"] = int(report.get("comments", item["comments"]) or 0)
                            item["shares"] = int(report.get("shares", 0) or 0)
                            item["shares_available"] = "shares" in report
                            item["watch"] = int(float(report.get("estimatedMinutesWatched", 0) or 0) * 60)
                            item["watch_available"] = "estimatedMinutesWatched" in report
                    for api_metric, target in (("impressions", "impressions"), ("uniqueViewers", "unique")):
                        try:
                            optional_rows = await youtube_analytics_report(client, analytics_token, start_date=start_day.isoformat(), end_date=end_day.isoformat(), metrics=api_metric, dimensions="video", max_results=200)
                            for report in optional_rows:
                                match = next((item for item in fetched if str(item["id"]) == str(report.get("video"))), None)
                                if match:
                                    match[target] = int(report.get(api_metric, 0) or 0)
                                    match["impressions_available" if target == "impressions" else "unique_available"] = api_metric in report
                        except httpx.HTTPStatusError:
                            pass
                except httpx.HTTPStatusError as report_error:
                    results.append({"platform":"youtube","status":"partial","message":f"Public video metrics fetched; YouTube Analytics report unavailable (HTTP {report_error.response.status_code}). Check OAuth token and yt-analytics.readonly and youtube.readonly scopes."})

                # Demographic reports use percentage for age/gender and view counts for countries.
                db.query(AudienceSegment).filter_by(user_id=user.id, platform="youtube", source="live").delete(synchronize_session=False)
                for dimension, metric in (("country", "views"), ("ageGroup", "viewerPercentage"), ("gender", "viewerPercentage")):
                    try:
                        rows = await youtube_analytics_report(client, analytics_token, start_date=start_day.isoformat(), end_date=end_day.isoformat(), metrics=metric, dimensions=dimension, max_results=200)
                        for item in rows:
                            label = str(item.get(dimension, "")).strip()
                            if dimension == "ageGroup":
                                label = label.replace("age", "").replace("-", "–")
                            elif dimension == "gender":
                                label = {"female": "Female", "male": "Male", "user_specified": "User-specified"}.get(label.lower(), label.title())
                            elif dimension == "country":
                                label = {"IN": "India", "LK": "Sri Lanka", "US": "United States", "GB": "United Kingdom", "CA": "Canada", "AU": "Australia", "AE": "United Arab Emirates", "SG": "Singapore", "MY": "Malaysia", "PK": "Pakistan", "BD": "Bangladesh", "NP": "Nepal", "ZZ": "Unknown"}.get(label.upper(), label.upper())
                            value = float(item.get(metric, 0) or 0)
                            if not label: continue
                            segment = AudienceSegment(user_id=user.id, platform="youtube", country=label if dimension=="country" else "Unknown", age_group=label if dimension=="ageGroup" else "Unknown", gender=label if dimension=="gender" else "Unknown", audience_count=int(value) if metric=="views" else 0, audience_value=value, metric_unit="views" if metric=="views" else "percent", source="live")
                            db.add(segment)
                    except httpx.HTTPStatusError:
                        pass
                # YouTube Analytics API does not expose an hour-of-day dimension for
                # channel reports. Do not fabricate an hourly activity curve from daily views.
                db.query(AudienceActivity).filter_by(user_id=user.id, platform="youtube", source="live").delete(synchronize_session=False)
          elif c.platform=="instagram":
            if not settings.instagram_access_token:
                results.append({"platform":"instagram","status":"not_configured","message":"Set INSTAGRAM_ACCESS_TOKEN in backend/.env, then restart the backend."})
                continue

            # Instagram Login (Meta's Unified Login flow) uses graph.instagram.com.
            # Its /me endpoint returns the numeric Instagram user_id. This avoids
            # mistakenly sending a username such as @myhandle as an object ID.
            host = settings.instagram_api_host.strip().removeprefix("https://").removeprefix("http://").strip("/")
            if not host:
                host = "graph.instagram.com"
            base_url = f"https://{host}/{settings.meta_graph_api_version}"
            token_params = {"access_token": settings.instagram_access_token}

            if host == "graph.instagram.com":
                me_response = await client.get(
                    f"{base_url}/me",
                    params={**token_params, "fields": "user_id,username"},
                )
                me_response.raise_for_status()
                me_data = me_response.json()
                resolved_id = str(me_data.get("user_id") or me_data.get("id") or "").strip()
                if not resolved_id:
                    raise ValueError("Instagram token did not return user_id. Check that this is an Instagram Login access token with instagram_business_basic permission.")
                c.external_account_id = resolved_id
                c.account_name = me_data.get("username") or c.account_name

            profile_response = await client.get(
                f"{base_url}/{c.external_account_id}",
                params={**token_params, "fields": "id,username,followers_count,media_count"},
            )
            profile_response.raise_for_status()
            profile_data = profile_response.json()
            c.account_name = profile_data.get("username") or c.account_name
            c.followers_available = "followers_count" in profile_data
            c.followers_count = int(profile_data.get("followers_count", 0) or 0) if c.followers_available else 0
            c.media_count = int(profile_data.get("media_count", 0) or 0)

            r=await client.get(
                f"{base_url}/{c.external_account_id}/media",
                params={**token_params, "fields":"id,caption,media_type,timestamp,like_count,comments_count,permalink", "limit":25},
            )
            r.raise_for_status()
            for x in r.json().get("data",[]):
              item={"id":x["id"],"title":(x.get("caption") or "Instagram media")[:480],"type":x.get("media_type","post").lower(),"views":0,"likes":int(x.get("like_count",0)),"comments":int(x.get("comments_count",0)),"shares":0,"saves":0,"impressions":0,"reach":0,"unique":0,"watch":0,"shares_available":False,"saves_available":False,"impressions_available":False,"reach_available":False,"unique_available":False,"watch_available":False,"published":x.get("timestamp")}
              # Media insights are optional and depend on professional-account permissions.
              for metric_name, target in (("reach","reach"),("impressions","impressions"),("saved","saves"),("shares","shares"),("views","views"),("plays","views")):
                try:
                  ir=await client.get(f"{base_url}/{x['id']}/insights",params={**token_params,"metric":metric_name})
                  if ir.is_success:
                    insight=ir.json().get("data",[])
                    if insight and insight[0].get("values"):
                      item[target]=int(insight[0]["values"][0].get("value",0) or 0)
                      item[{"reach":"reach_available","impressions":"impressions_available","saved":"saves_available","shares":"shares_available","views":"unique_available","plays":"unique_available"}[metric_name]]=True
                except Exception:
                  pass
              fetched.append(item)
          elif c.platform=="facebook":
            if not settings.facebook_access_token:
                results.append({"platform":"facebook","status":"not_configured","message":"Set FACEBOOK_ACCESS_TOKEN in backend/.env and verify the Page ID and app permissions."})
                continue
            page_response = await client.get(
                f"https://graph.facebook.com/{settings.meta_graph_api_version}/{c.external_account_id}",
                params={"fields": "id,name,followers_count,fan_count", "access_token": settings.facebook_access_token},
            )
            page_response.raise_for_status()
            page_data = page_response.json()
            c.account_name = page_data.get("name") or c.account_name
            c.followers_available = "followers_count" in page_data or "fan_count" in page_data
            c.followers_count = int(page_data.get("followers_count") or page_data.get("fan_count") or 0) if c.followers_available else 0
            r=await client.get(f"https://graph.facebook.com/{settings.meta_graph_api_version}/{c.external_account_id}/posts",params={"fields":"id,message,created_time,shares,likes.summary(true),comments.summary(true)","access_token":settings.facebook_access_token,"limit":25})
            r.raise_for_status()
            for x in r.json().get("data",[]):
              item={"id":x["id"],"title":(x.get("message") or "Facebook post")[:480],"type":"post","views":0,"likes":int(x.get("likes",{}).get("summary",{}).get("total_count",0)),"comments":int(x.get("comments",{}).get("summary",{}).get("total_count",0)),"shares":int(x.get("shares",{}).get("count",0)),"saves":0,"impressions":0,"reach":0,"unique":0,"watch":0,"shares_available":"shares" in x,"saves_available":False,"impressions_available":False,"reach_available":False,"unique_available":False,"watch_available":False,"published":x.get("created_time")}
              try:
                ir=await client.get(f"https://graph.facebook.com/{settings.meta_graph_api_version}/{x['id']}/insights",params={"metric":"post_impressions,post_impressions_unique","access_token":settings.facebook_access_token})
                if ir.is_success:
                  for metric in ir.json().get("data",[]):
                    value=(metric.get("values") or [{}])[0].get("value",0)
                    if metric.get("name")=="post_impressions": item["impressions"]=int(value or 0); item["impressions_available"]=True
                    if metric.get("name")=="post_impressions_unique": item["reach"]=int(value or 0); item["reach_available"]=True
              except Exception:
                pass
              fetched.append(item)
          elif c.platform=="x":
            if not settings.x_bearer_token:
                results.append({"platform":"x","status":"not_configured","message":"Set X_BEARER_TOKEN in backend/.env and restart the backend."})
                continue
            headers={"Authorization":f"Bearer {settings.x_bearer_token}"}
            profile=await client.get(f"https://api.x.com/2/users/{c.external_account_id}",headers=headers,params={"user.fields":"name,username,public_metrics"})
            profile.raise_for_status()
            pdata=profile.json().get("data",{})
            c.account_name=pdata.get("name") or pdata.get("username") or c.account_name
            pm=pdata.get("public_metrics",{})
            c.followers_count=int(pm.get("followers_count",0) or 0); c.followers_available="followers_count" in pm
            c.media_count=int(pm.get("tweet_count",0) or 0)
            tweets=await client.get(f"https://api.x.com/2/users/{c.external_account_id}/tweets",headers=headers,params={"max_results":100,"tweet.fields":"created_at,public_metrics"})
            tweets.raise_for_status()
            for post in tweets.json().get("data",[]):
              pm=post.get("public_metrics",{})
              fetched.append({"id":post["id"],"title":post.get("text","X post")[:480],"type":"post","views":int(pm.get("impression_count",0) or 0),"likes":int(pm.get("like_count",0) or 0),"comments":int(pm.get("reply_count",0) or 0),"shares":int(pm.get("retweet_count",0) or 0),"saves":0,"impressions":int(pm.get("impression_count",0) or 0),"reach":0,"unique":0,"watch":0,"shares_available":"retweet_count" in pm,"saves_available":False,"impressions_available":"impression_count" in pm,"reach_available":False,"unique_available":False,"watch_available":False,"published":post.get("created_at")})
          elif c.platform=="linkedin":
            if not settings.linkedin_access_token:
                results.append({"platform":"linkedin","status":"not_configured","message":"Set LINKEDIN_ACCESS_TOKEN in backend/.env with approved organization permissions."})
                continue
            org_urn=f"urn:li:organization:{c.external_account_id}"
            headers={"Authorization":f"Bearer {settings.linkedin_access_token}","LinkedIn-Version":settings.linkedin_api_version,"X-Restli-Protocol-Version":"2.0.0"}
            profile=await client.get(f"https://api.linkedin.com/rest/organizations/{c.external_account_id}",headers=headers)
            profile.raise_for_status()
            pdata=profile.json()
            c.account_name=pdata.get("localizedName") or c.account_name
            follower_resp=await client.get("https://api.linkedin.com/rest/organizationalEntityFollowerStatistics",headers=headers,params={"q":"organizationalEntity","organizationalEntity":org_urn})
            if follower_resp.is_success:
              elements=follower_resp.json().get("elements",[])
              if elements:
                c.followers_count=int(elements[0].get("followerCounts",{}).get("organicFollowerCount",0) or 0); c.followers_available=True
            posts_resp=await client.get("https://api.linkedin.com/rest/posts",headers=headers,params={"q":"author","author":org_urn,"count":25,"sortBy":"LAST_MODIFIED"})
            posts_resp.raise_for_status()
            elements=posts_resp.json().get("elements",[])
            c.media_count=len(elements)
            for post in elements:
              post_id=str(post.get("id",""))
              if not post_id: continue
              fetched.append({"id":post_id,"title":str(post.get("commentary") or "LinkedIn company update")[:480],"type":"post","views":0,"likes":0,"comments":0,"shares":0,"saves":0,"impressions":0,"reach":0,"unique":0,"watch":0,"shares_available":False,"saves_available":False,"impressions_available":False,"reach_available":False,"unique_available":False,"watch_available":False,"published":None})
          if c.platform == "instagram" and not c.media_count:
            c.media_count = len(fetched)
          if c.platform == "facebook" and not c.media_count:
            c.media_count = len(fetched)
          for x in fetched:
            row=db.query(ContentPost).filter_by(user_id=user.id,platform=c.platform,external_post_id=x["id"]).first()
            if not row:
              row=ContentPost(user_id=user.id,platform=c.platform,external_post_id=x["id"])
              db.add(row)
            row.title=x["title"]; row.content_type=x["type"]; row.views=x["views"]; row.likes=x["likes"]; row.comments=x["comments"]; row.shares=x["shares"]; row.saves=x["saves"]; row.impressions=x["impressions"]; row.reach=x["reach"]; row.unique_viewers=x["unique"]; row.watch_time_seconds=x["watch"]; row.shares_available=x.get("shares_available",False); row.saves_available=x.get("saves_available",False); row.impressions_available=x.get("impressions_available",False); row.reach_available=x.get("reach_available",False); row.unique_viewers_available=x.get("unique_available",False); row.watch_time_available=x.get("watch_available",False); row.source="live"
            if x.get("published"):
              try: row.published_at=datetime.fromisoformat(x["published"].replace("Z","+00:00"))
              except Exception: pass
          c.connection_status="connected"; c.last_synced_at=datetime.now(timezone.utc)
          db.commit()
          results.append({"platform":c.platform,"status":"success","records":len(fetched),"message":"Fetched public/authorized post metrics. Some audience and video insight fields require additional platform permissions."})
        except httpx.HTTPStatusError as e:
          db.rollback()
          failed = db.query(SocialConnection).filter_by(id=c.id, user_id=user.id).first()
          if failed:
            failed.connection_status = "error"
            db.commit()
          results.append({"platform":c.platform,"status":"error","message":f"Platform API returned HTTP {e.response.status_code}: {e.response.text[:300]}"})
        except Exception as e:
          db.rollback()
          failed = db.query(SocialConnection).filter_by(id=c.id, user_id=user.id).first()
          if failed:
            failed.connection_status = "error"
            db.commit()
          results.append({"platform":c.platform,"status":"error","message":str(e)[:300]})
    return {"results":results}
