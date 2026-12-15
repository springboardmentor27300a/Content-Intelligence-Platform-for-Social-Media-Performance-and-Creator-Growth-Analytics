#!/bin/bash
set -e
export PATH="/usr/local/bin:/opt/homebrew/bin:/Library/Frameworks/Python.framework/Versions/3.13/bin:$PATH"

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "=================================================="
echo "  Creator Dashboard - Offline Full-Stack Launcher"
echo "=================================================="

# Free ports 8000 / 5173 if previous instances are lingering
lsof -ti:8000 | xargs kill -9 2>/dev/null || true
lsof -ti:5173 | xargs kill -9 2>/dev/null || true

echo "Starting FastAPI backend on http://127.0.0.1:8000 ..."
(cd "$ROOT_DIR/backend" && python3 -m uvicorn app.main:app --reload --port 8000) &
BACKEND_PID=$!

echo "Starting Vite frontend on http://localhost:5173 ..."
(cd "$ROOT_DIR/frontend" && npm run dev) &
FRONTEND_PID=$!

# Open browser automatically after servers spin up
(sleep 3 && open "http://localhost:5173" 2>/dev/null || true) &

echo ""
echo "App URL:      http://localhost:5173"
echo "Backend Docs: http://127.0.0.1:8000/docs"
echo "Press Ctrl+C to stop both servers."
echo ""

trap 'kill $BACKEND_PID $FRONTEND_PID 2>/dev/null || true' EXIT
wait
