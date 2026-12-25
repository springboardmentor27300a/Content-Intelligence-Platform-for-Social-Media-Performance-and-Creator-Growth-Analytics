"""Simple API latency benchmark (in-process, no network). Usage:  python scripts/benchmark.py [runs]
Uses DATABASE_URL (default: temporary SQLite) and the seeded demo creator. Results depend on the machine and data size."""
import os, statistics, sys, tempfile, time
from concurrent.futures import ThreadPoolExecutor

os.environ.setdefault("DATABASE_URL", f"sqlite:///{os.path.join(tempfile.mkdtemp(), 'bench.db')}")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402

RUNS = int(sys.argv[1]) if len(sys.argv) > 1 else 30
ENDPOINTS = ["/api/dashboard/summary", "/api/analytics/engagement?days=30", "/api/analytics/audience?days=30", "/api/analytics/growth?days=90",
             "/api/analytics/trends?days=60", "/api/revenue/summary?days=90", "/api/revenue/trends?periods=12", "/api/kpis", "/api/notifications",
             "/api/reports/export?report_type=revenue&format=pdf&days=30", "/api/reports/export?report_type=engagement&format=xlsx&days=30"]


def main():
    with TestClient(app) as c:
        tok = c.post("/api/auth/login", data={"username": "creator@creatoriq.local", "password": "Creator123!"}).json()["access_token"]
        h = {"Authorization": f"Bearer {tok}"}
        print(f"runs per endpoint: {RUNS}\n{'endpoint':70s} {'p50 ms':>8s} {'p95 ms':>8s}")
        for u in ENDPOINTS:
            c.get(u, headers=h)  # warm-up
            t = []
            for _ in range(RUNS if "export" not in u else max(5, RUNS // 4)):
                s = time.perf_counter(); r = c.get(u, headers=h); t.append((time.perf_counter() - s) * 1000)
                assert r.status_code == 200, (u, r.status_code)
            t.sort()
            print(f"{u[:70]:70s} {statistics.median(t):8.1f} {t[int(len(t) * 0.95) - 1]:8.1f}")
        urls = ["/api/kpis", "/api/analytics/engagement", "/api/analytics/growth", "/api/revenue/summary", "/api/notifications"]
        n = 100
        s = time.perf_counter()
        with ThreadPoolExecutor(max_workers=20) as ex:
            codes = list(ex.map(lambda i: c.get(urls[i % len(urls)], headers=h).status_code, range(n)))
        el = time.perf_counter() - s
        print(f"\nConcurrency: {n} requests, 20 threads: {codes.count(200)}/{n} OK in {el:.2f}s ({n / el:.0f} req/s)")


main()
