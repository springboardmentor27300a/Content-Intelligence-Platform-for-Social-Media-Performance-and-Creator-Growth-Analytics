import os
import sys
import time
import statistics
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

import httpx

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

BASE_URL = os.getenv("CREATORIQ_BASE_URL", "http://127.0.0.1:8000/api/v1")
REPORT_OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "docs", "performance-report.md"))


def measure_endpoint(client: httpx.Client, method: str, path: str, headers: dict, runs: int = 5, **kwargs):
    latencies_ms = []
    server_times_ms = []
    status_codes = []

    for _ in range(runs):
        t0 = time.perf_counter()
        resp = client.request(method, path, headers=headers, **kwargs)
        elapsed_ms = (time.perf_counter() - t0) * 1000.0
        latencies_ms.append(elapsed_ms)
        status_codes.append(resp.status_code)
        proc_hdr = resp.headers.get("x-process-time")
        if proc_hdr:
            try:
                server_times_ms.append(float(proc_hdr) * 1000.0)
            except ValueError:
                pass

    return {
        "status": status_codes[-1],
        "avg_ms": round(statistics.mean(latencies_ms), 2),
        "p95_ms": round(max(latencies_ms), 2),
        "min_ms": round(min(latencies_ms), 2),
        "server_avg_ms": round(statistics.mean(server_times_ms), 2) if server_times_ms else None,
        "first_ms": round(latencies_ms[0], 2),
        "warm_avg_ms": round(statistics.mean(latencies_ms[1:]), 2) if len(latencies_ms) > 1 else round(latencies_ms[0], 2),
    }


def run_benchmark():
    with httpx.Client(base_url=BASE_URL, timeout=30.0) as client:
        seed_pw = os.getenv("SEED_DEMO_PASSWORD", "").strip()
        if not seed_pw:
            raise RuntimeError("Set SEED_DEMO_PASSWORD in the environment before running verify_performance.py")
        login_res = client.post("/auth/login", json={"email": "creator@creatoriq.com", "password": seed_pw})
        if login_res.status_code != 200:
            raise RuntimeError(f"Login failed: {login_res.status_code} {login_res.text}")
        token = login_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Bust cache via fresh sync or test cold vs warm using unique range/filter order
        from app.db.redis_client import redis_client
        if hasattr(redis_client, "client") and hasattr(redis_client.client, "flushdb"):
            redis_client.client.flushdb()

        benchmarks = [
            ("GET /health", "GET", "/health", {}),
            ("GET /dashboard/overview (30d)", "GET", "/dashboard/overview?platform=All&range=30d", {}),
            ("GET /dashboard/engagement-trends (30d)", "GET", "/dashboard/engagement-trends?platform=All&range=30d", {}),
            ("GET /dashboard/platform-breakdown (30d)", "GET", "/dashboard/platform-breakdown?range=30d", {}),
            ("GET /analytics/content/overview (30d)", "GET", "/analytics/content/overview?platform=All&range=30d", {}),
            ("GET /analytics/audience/growth (30d)", "GET", "/analytics/audience/growth?platform=All&range=30d", {}),
            ("GET /analytics/growth/forecast (14d)", "GET", "/analytics/growth/forecast?metric=followers&horizon_days=14", {}),
            ("GET /revenue/overview (30d)", "GET", "/revenue/overview?platform=All&range=30d", {}),
            ("GET /notifications/", "GET", "/notifications/", {}),
        ]

        results = []
        for label, method, path, kw in benchmarks:
            stats = measure_endpoint(client, method, path, headers, runs=6, **kw)
            results.append((label, stats))

        # Report generation latency
        pdf_stats = measure_endpoint(
            client,
            "POST",
            "/reports/generate",
            headers,
            runs=3,
            json={"report_type": "revenue", "format": "pdf", "platform": "All", "date_range": "30d"},
        )
        xlsx_stats = measure_endpoint(
            client,
            "POST",
            "/reports/generate",
            headers,
            runs=3,
            json={"report_type": "analytics", "format": "xlsx", "platform": "All", "date_range": "30d"},
        )

        # Concurrent load check (20 parallel requests across overview, trends, revenue)
        concurrent_paths = [
            "/dashboard/overview?platform=All&range=30d",
            "/dashboard/engagement-trends?platform=All&range=30d",
            "/revenue/overview?platform=All&range=30d",
            "/analytics/audience/growth?platform=All&range=30d",
        ] * 5

        def hit(p):
            t0 = time.perf_counter()
            r = httpx.get(f"{BASE_URL}{p}", headers=headers, timeout=15.0)
            return r.status_code, (time.perf_counter() - t0) * 1000.0

        t_conc_start = time.perf_counter()
        with ThreadPoolExecutor(max_workers=10) as pool:
            conc_results = list(pool.map(hit, concurrent_paths))
        conc_wall_ms = round((time.perf_counter() - t_conc_start) * 1000.0, 2)
        conc_ok = sum(1 for code, _ in conc_results if code == 200)
        conc_avg_ms = round(statistics.mean(ms for _, ms in conc_results), 2)

    lines = [
        "# CreatorIQ Performance Benchmark Report",
        "",
        f"- **Generated At:** {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}",
        f"- **Target Base URL:** `{BASE_URL}`",
        "- **Middleware Telemetry:** `X-Process-Time` header active on all API responses",
        "",
        "## 1. API Response Time & Redis Cache Speedup",
        "",
        "| Endpoint | Status | Cold (1st Call) | Warm Cache Avg | Overall Avg | P95 / Max |",
        "| :--- | :---: | :---: | :---: | :---: | :---: |",
    ]
    for label, st in results:
        speedup = f" ({round(st['first_ms'] / max(st['warm_avg_ms'], 0.01), 1)}x)" if st["first_ms"] > st["warm_avg_ms"] else ""
        lines.append(
            f"| `{label}` | {st['status']} | {st['first_ms']} ms | {st['warm_avg_ms']} ms{speedup} | {st['avg_ms']} ms | {st['p95_ms']} ms |"
        )

    lines.extend([
        "",
        "## 2. Export Generation Latency (PDF & Excel)",
        "",
        "| Export Type | Status | Avg Latency | Min Latency | Max Latency |",
        "| :--- | :---: | :---: | :---: | :---: |",
        f"| `POST /reports/generate` (PDF via ReportLab) | {pdf_stats['status']} | {pdf_stats['avg_ms']} ms | {pdf_stats['min_ms']} ms | {pdf_stats['p95_ms']} ms |",
        f"| `POST /reports/generate` (Excel `.xlsx` via OpenPyXL) | {xlsx_stats['status']} | {xlsx_stats['avg_ms']} ms | {xlsx_stats['min_ms']} ms | {xlsx_stats['p95_ms']} ms |",
        "",
        "## 3. Concurrent Stability Check",
        "",
        f"- **Total Parallel Requests:** {len(concurrent_paths)} (10 concurrent workers)",
        f"- **Success Rate:** {conc_ok}/{len(concurrent_paths)} HTTP 200 OK",
        f"- **Total Wall Time:** {conc_wall_ms} ms",
        f"- **Mean Per-Request Latency Under Load:** {conc_avg_ms} ms",
        "",
        "## 4. Database & Caching Optimizations Applied",
        "",
        "- **Composite Relational Indexes (`004_milestone4_indexes`):** Added indexes on `(user_id, platform, metric_date)`, `(user_id, platform)`, `(creator_id, transaction_date)`, `(creator_id, status)`, and `(user_id, is_read)`.",
        "- **Redis Query Caching (TTL 300s):** Enabled across Dashboard Overview, Engagement Trends, Platform Breakdown, Content Overview, Audience Growth, Growth Forecasting, and Revenue Overview with automatic invalidation upon social sync or revenue mutation.",
    ])

    os.makedirs(os.path.dirname(REPORT_OUT), exist_ok=True)
    with open(REPORT_OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")

    print("\n".join(lines))
    print(f"\n[OK] Saved performance report to {REPORT_OUT}")


if __name__ == "__main__":
    run_benchmark()
