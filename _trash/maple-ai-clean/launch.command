#!/bin/bash
# ══════════════════════════════════════════════════════════
# Maple AI Studio — One-Click macOS Launcher
# Double-click this file in Finder to start the application!
# ══════════════════════════════════════════════════════════

cd "$(dirname "$0")"

PORT=3000
while lsof -Pi :$PORT -sTCP:LISTEN -t >/dev/null ; do
    PORT=$((PORT+1))
done

echo "Starting Maple AI on port $PORT..."
python3 -m http.server $PORT &
PID=$!

sleep 1
open "http://localhost:$PORT/index.html"

echo ""
echo "=========================================================="
echo "  Maple AI is running at: http://localhost:$PORT"
echo "  Keep this window open while using the app."
echo "  Press Ctrl+C to stop the server."
echo "=========================================================="

wait $PID
