#!/bin/bash
# Serves the game on this computer and opens it. Close the window to stop.
fail() {
  echo "Could not start: $1"
  read -r -p "Press Return to close."
  exit 1
}

DIR="$(cd "$(dirname "$0")" 2>/dev/null && pwd)/public"
head -c 1 "$DIR/index.html" >/dev/null 2>&1 || fail "cannot read $DIR. Allow Terminal in System Settings > Privacy & Security > Files and Folders."
for p in /opt/homebrew/bin/python3 /usr/local/bin/python3 /usr/bin/python3; do
  if [ -x "$p" ] && "$p" -c "import http.server" >/dev/null 2>&1; then PY="$p"; break; fi
done
[ -n "$PY" ] || fail "Python 3 is missing. Run: xcode-select --install"

for PORT in 8733 8734 8735 8736 8737; do
  URL="http://127.0.0.1:$PORT/"
  if curl -s -m 2 "$URL" | grep -q "Virginia Tech in 3D"; then
    open "$URL"
    exit 0
  fi
  nc -z 127.0.0.1 "$PORT" 2>/dev/null && continue
  "$PY" -m http.server "$PORT" --bind 127.0.0.1 --directory "$DIR" >/dev/null 2>&1 &
  SERVER=$!
  trap 'kill $SERVER 2>/dev/null' EXIT HUP INT TERM
  for _ in {1..20}; do
    curl -s -o /dev/null -f -m 2 "$URL" && break
    sleep 0.3
  done
  curl -s -o /dev/null -f -m 2 "$URL" || fail "the page did not respond."
  echo "Running at $URL"
  open "$URL"
  wait $SERVER
  exit
done
fail "ports 8733 to 8737 are busy."
