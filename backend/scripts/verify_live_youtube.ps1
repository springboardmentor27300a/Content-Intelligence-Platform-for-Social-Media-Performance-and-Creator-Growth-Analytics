$pw = $env:SEED_DEMO_PASSWORD; if (-not $pw) { throw "Set SEED_DEMO_PASSWORD before running." }
$body = @{ email = "creator@creatoriq.com"; password = $pw } | ConvertTo-Json
$login = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/auth/login' -Method Post -ContentType 'application/json' -Body $body
$token = $login.access_token
$headers = @{ Authorization = "Bearer $token" }
Write-Host "=== 1. Logged in successfully as $($login.user.full_name) ==="

# 2. Connect YouTube via @GoogleDevelopers
Write-Host "`n=== 2. Connecting YouTube channel via @GoogleDevelopers ==="
$connectRes = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/integrations/connect' -Method Post -ContentType 'application/json' -Headers $headers -Body '{"platform":"YouTube","handle":"@GoogleDevelopers"}'
Write-Host "Connected Username: $($connectRes.platform_username)"
Write-Host "Channel ID: $($connectRes.platform_user_id)"
Write-Host "Followers / Subscribers: $($connectRes.followers_count)"
Write-Host "Avatar URL: $($connectRes.profile_avatar_url)"
Write-Host "Sync Status: $($connectRes.sync_status)"

# 3. Trigger live sync
Write-Host "`n=== 3. Triggering Live YouTube Sync for account $($connectRes.id) ==="
$syncRes = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/integrations/$($connectRes.id)/sync" -Method Post -Headers $headers
Write-Host "Sync Status: $($syncRes.status)"
Write-Host "Sync Message: $($syncRes.message)"
Write-Host "Items Synced: $($syncRes.details.items_synced)"
Write-Host "Total Views: $($syncRes.details.views)"

# 4. Verify Content Posts in Content Analytics
Write-Host "`n=== 4. Verifying Synced Live YouTube Posts in Content Analytics ==="
$postsRes = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/content/posts?platform=YouTube&limit=5' -Headers $headers
Write-Host "Total YouTube Posts in MongoDB: $($postsRes.total)"
foreach ($p in $postsRes.posts) {
    Write-Host " - Video: $($p.title)"
    Write-Host "   URL: $($p.url) | Views: $($p.views) | Likes: $($p.likes) | Comments: $($p.comments) | ER%: $($p.engagement_rate)%"
    Write-Host "   Tags: $(($p.tags) -join ', ')"
}

# 5. Verify Overview Dashboard Stats
Write-Host "`n=== 5. Verifying Overview Dashboard for YouTube ==="
$overview = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/dashboard/overview?platform=YouTube' -Headers $headers
Write-Host "Dashboard Total Followers: $($overview.total_followers)"
Write-Host "Dashboard Total Views: $($overview.total_views)"
Write-Host "Dashboard Engagement Rate: $($overview.engagement_rate)%"
Write-Host "Dashboard Estimated Revenue: `$$($overview.estimated_revenue)"

# 6. Verify Growth Hashtags extracted from synced videos
Write-Host "`n=== 6. Verifying Growth Hashtags Leaderboard ==="
$tags = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/growth/hashtags?platform=YouTube' -Headers $headers
foreach ($t in ($tags | Select-Object -First 5)) {
    Write-Host " - $($t.hashtag) | Usage: $($t.usage_count) | Avg Reach: $($t.avg_reach) | ER Lift: $($t.engagement_lift_pct)%"
}

# 7. Connect YouTube via Channel ID
Write-Host "`n=== 7. Connecting YouTube via Channel ID UC_x5XG1OV2P6uZZ5FSM9Ttw ==="
$connectIdRes = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/integrations/connect' -Method Post -ContentType 'application/json' -Headers $headers -Body '{"platform":"YouTube","handle":"UC_x5XG1OV2P6uZZ5FSM9Ttw"}'
Write-Host "Connected via Channel ID: Username: $($connectIdRes.platform_username) | Followers: $($connectIdRes.followers_count)"

# 8. Test Invalid Channel Handling
Write-Host "`n=== 8. Testing Invalid Channel Error Handling ==="
try {
    $errRes = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/integrations/connect' -Method Post -ContentType 'application/json' -Headers $headers -Body '{"platform":"YouTube","handle":"@invalid_nonexistent_channel_998877"}'
} catch {
    Write-Host "Expected Error Caught: $($_.ErrorDetails.Message)"
}
