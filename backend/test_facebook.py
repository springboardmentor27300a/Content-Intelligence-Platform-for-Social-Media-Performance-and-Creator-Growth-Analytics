
import os
import requests
from dotenv import load_dotenv

load_dotenv()

PAGE_ID = os.getenv("FACEBOOK_PAGE_ID")
TOKEN = os.getenv("FACEBOOK_ACCESS_TOKEN")

url = f"https://graph.facebook.com/v27.0/{PAGE_ID}/insights"

params = {
    "metric": "page_total_actions",
    "period": "day",
    "access_token": TOKEN
}

response = requests.get(url, params=params, timeout=20)
result = response.json()

print("HTTP Status:", response.status_code)

if response.status_code == 200:
    for metric in result.get("data", []):
        print("Metric:", metric["name"])
        print("Values:", metric["values"])
    print("Facebook connection successful!")
else:
    print("API Error:", result.get("error", {}).get("message"))
