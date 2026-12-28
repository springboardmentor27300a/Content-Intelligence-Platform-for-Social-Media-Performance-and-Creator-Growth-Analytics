$pw = $env:SEED_DEMO_PASSWORD; if (-not $pw) { throw "Set SEED_DEMO_PASSWORD before running." }
$body = @{ email = "creator@creatoriq.com"; password = $pw } | ConvertTo-Json
$loginRes = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/auth/login' -Method Post -ContentType 'application/json' -Body $body
$token = $loginRes.access_token
Write-Host "Token obtained successfully. Role: $($loginRes.user.role)"
$headers = @{ Authorization = "Bearer $token" }

# 1. Accounts
$accounts = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/integrations/accounts' -Headers $headers
Write-Host "Accounts count: $($accounts.Count)"

# 2. Sync account
$firstId = $accounts[0].id
$syncRes = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/v1/integrations/$firstId/sync" -Method Post -Headers $headers
Write-Host "Sync response status: $($syncRes.status) message: $($syncRes.message)"

# 3. Sync logs
$logs = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/integrations/sync-logs' -Headers $headers
Write-Host "Sync logs count: $($logs.Count)"

# 4. Content overview
$contentOverview = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/content/overview' -Headers $headers
Write-Host "Content overview total views: $($contentOverview.total_views) engagement rate: $($contentOverview.avg_engagement_rate)"

# 5. Content posts
$posts = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/content/posts' -Headers $headers
Write-Host "Posts count: $($posts.total)"

# 6. Audience growth
$growth = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/audience/growth' -Headers $headers
Write-Host "Audience growth points: $($growth.Count)"

# 7. Demographics
$demo = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/audience/demographics' -Headers $headers
Write-Host "Demographics age keys: $(($demo.age_distribution.psobject.properties.name) -join ', ') devices: $(($demo.device_usage.psobject.properties.name) -join ', ')"

# 8. Active hours
$active = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/audience/active-hours' -Headers $headers
Write-Host "Active hour heatmap cells: $($active.Count)"

# 9. Growth trends
$trends = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/growth/trends' -Headers $headers
Write-Host "Growth trends topics: $($trends.Count)"

# 10. Hashtags
$tags = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/growth/hashtags' -Headers $headers
Write-Host "Hashtags count: $($tags.Count)"

# 11. Forecast
$forecast = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/growth/forecast?horizon_days=30' -Headers $headers
Write-Host "Forecast historical points: $($forecast.historical_points) projected points: $($forecast.projected_points) total data points: $($forecast.data.Count) model: $($forecast.model_type) growth rate %: $($forecast.growth_rate_pct)"

# 12. Top performing
$top = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/content/top-performing?rank_by=views&limit=3' -Headers $headers
Write-Host "Top performing posts count: $($top.top_posts.Count) rank metric: $($top.metric_ranked)"

# 13. Content compare
$compare = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/content/compare' -Headers $headers
Write-Host "Compare items count: $($compare.items.Count) average views: $($compare.averages.views)"

# 14. Content trends
$contentTrends = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/content/trends' -Headers $headers
Write-Host "Content trends points: $($contentTrends.Count)"
