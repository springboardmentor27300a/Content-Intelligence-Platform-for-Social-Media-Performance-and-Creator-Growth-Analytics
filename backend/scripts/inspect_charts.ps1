$pw = $env:SEED_DEMO_PASSWORD; if (-not $pw) { throw "Set SEED_DEMO_PASSWORD before running." }
$body = @{ email = "creator@creatoriq.com"; password = $pw } | ConvertTo-Json
$login = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/auth/login' -Method Post -ContentType 'application/json' -Body $body
$token = $login.access_token
$headers = @{ Authorization = "Bearer $token" }

Write-Host "--- 1. Dashboard Trends ---"
$trends = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/dashboard/engagement-trends?platform=All&range=30d' -Headers $headers
$trends[0] | ConvertTo-Json

Write-Host "`n--- 2. Dashboard Breakdown ---"
$breakdown = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/dashboard/platform-breakdown?range=30d' -Headers $headers
$breakdown[0] | ConvertTo-Json

Write-Host "`n--- 3. Content Trends ---"
$cTrends = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/content/trends?platform=All&range=30d' -Headers $headers
$cTrends[0] | ConvertTo-Json

Write-Host "`n--- 4. Audience Growth ---"
$growth = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/audience/growth?platform=All&range=30d' -Headers $headers
$growth[0] | ConvertTo-Json

Write-Host "`n--- 5. Audience Demographics ---"
$demo = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/audience/demographics?platform=All' -Headers $headers
$demo | ConvertTo-Json -Depth 3

Write-Host "`n--- 6. Growth Forecast ---"
$forecast = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/v1/analytics/growth/forecast?metric=followers&horizon_days=14' -Headers $headers
Write-Host "Historical Point:"
$forecast.data[0] | ConvertTo-Json
Write-Host "Projected Point:"
$forecast.data[-1] | ConvertTo-Json
