#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
SERVER_DIR="$ROOT_DIR/server"

cleanup() {
  if [[ -n "${SERVER_PID:-}" ]] && kill -0 "$SERVER_PID" 2>/dev/null; then
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT

echo "==> Building server"
(cd "$SERVER_DIR" && npm run build >/dev/null)

echo "==> Starting server"
(cd "$SERVER_DIR" && node dist/index.js >/tmp/bh-demo-server.log 2>&1) &
SERVER_PID=$!

for _ in {1..30}; do
  if curl -sS http://localhost:3001/api/health >/dev/null 2>&1; then
    break
  fi
  sleep 0.2
done

if ! curl -sS http://localhost:3001/api/health >/dev/null 2>&1; then
  echo "FAIL: server did not become ready"
  exit 1
fi

echo "==> Running checks"

CATALOG_JSON="$(curl -sS http://localhost:3001/api/catalog)"
CATALOG_COUNT="$(node -e 'const o=JSON.parse(process.argv[1]); process.stdout.write(String(o.items?.length ?? 0));' "$CATALOG_JSON")"
if [[ "$CATALOG_COUNT" -lt 10 ]]; then
  echo "FAIL: expected at least 10 catalog items, got $CATALOG_COUNT"
  exit 1
fi

CALC1="$(curl -sS -X POST http://localhost:3001/api/rentals/calculate \
  -H 'Content-Type: application/json' \
  -d '{"location":"New York","startDate":"2026-02-15","returnDate":"2026-02-18","items":[{"itemId":"cam-sony-a7iv","insuranceSelected":true},{"itemId":"audio-mkh416","insuranceSelected":true}]}')"

RID1="$(node -e 'const o=JSON.parse(process.argv[1]); process.stdout.write(o.rentalId);' "$CALC1")"
DAYS1="$(node -e 'const o=JSON.parse(process.argv[1]); process.stdout.write(String(o.rentalDays));' "$CALC1")"
DISC1="$(node -e 'const o=JSON.parse(process.argv[1]); process.stdout.write(String(o.discountRate));' "$CALC1")"
AUDIO_INS1="$(node -e 'const o=JSON.parse(process.argv[1]); const i=o.itemsBreakdown.find(x=>x.itemId==="audio-mkh416"); process.stdout.write(String(i?.insuranceCost ?? ""));' "$CALC1")"

if [[ "$DAYS1" != "3" ]]; then
  echo "FAIL: expected rentalDays=3, got $DAYS1"
  exit 1
fi
if [[ "$DISC1" != "0.1" ]]; then
  echo "FAIL: expected discountRate=0.1 for 3 days, got $DISC1"
  exit 1
fi
if [[ "$AUDIO_INS1" != "0" ]]; then
  echo "FAIL: expected audio insuranceCost=0, got $AUDIO_INS1"
  exit 1
fi

curl -sS -X PATCH http://localhost:3001/api/catalog/cam-sony-a7iv/rate \
  -H 'Content-Type: application/json' \
  -d '{"dailyRate":150}' >/dev/null

CALC2="$(curl -sS -X POST http://localhost:3001/api/rentals/calculate \
  -H 'Content-Type: application/json' \
  -d '{"location":"New York","startDate":"2026-02-15","returnDate":"2026-02-18","items":[{"itemId":"cam-sony-a7iv","insuranceSelected":true},{"itemId":"audio-mkh416","insuranceSelected":true}]}')"

TOTAL1="$(node -e 'const o=JSON.parse(process.argv[1]); process.stdout.write(String(o.total));' "$CALC1")"
TOTAL2="$(node -e 'const o=JSON.parse(process.argv[1]); process.stdout.write(String(o.total));' "$CALC2")"
RETR1="$(curl -sS http://localhost:3001/api/rentals/$RID1)"
RETR1_TOTAL="$(node -e 'const o=JSON.parse(process.argv[1]); process.stdout.write(String(o.total));' "$RETR1")"

if [[ "$TOTAL1" == "$TOTAL2" ]]; then
  echo "FAIL: expected recalculated total to change after rate update"
  exit 1
fi
if [[ "$RETR1_TOTAL" != "$TOTAL1" ]]; then
  echo "FAIL: expected retrieved original total to remain unchanged"
  echo "      original=$TOTAL1 retrieved=$RETR1_TOTAL"
  exit 1
fi

echo "PASS: catalog_count=$CATALOG_COUNT"
echo "PASS: rentalDays/discount/insurance checks"
echo "PASS: historical pricing preserved"
echo "      original_total=$TOTAL1"
echo "      recalculated_total_after_rate_change=$TOTAL2"
echo "      retrieved_original_total=$RETR1_TOTAL"
echo "==> Demo checks completed"
