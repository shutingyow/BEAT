#!/usr/bin/env bash
# Production rehearsal for Alex demo — hits same backend as Telegram webhook.
set -euo pipefail

BASE="${BEAT_REHEARSAL_URL:-${PULSE_REHEARSAL_URL:-https://pulse-rho-sand.vercel.app/api/chat}}"
PERSONA="group"
OUT="/tmp/beat-rehearsal-$$"
mkdir -p "$OUT"

ask() {
  local key="$1"
  local message="$2"
  local start end elapsed
  start=$(python3 -c 'import time; print(time.time())')
  curl -s -w "\n__HTTP__%{http_code}\n__TIME__%{time_total}\n" \
    -X POST "$BASE" \
    -H "Content-Type: application/json" \
    -d "{\"message\": $(python3 -c 'import json,sys; print(json.dumps(sys.argv[1]))' "$message"), \"personaId\": \"$PERSONA\"}" \
    > "$OUT/${key}.raw" 2>/dev/null || true
  end=$(python3 -c 'import time; print(time.time())')
  elapsed=$(python3 -c "print(round(float('$end') - float('$start'), 1))")
  python3 - "$key" "$message" "$elapsed" "$OUT/${key}.raw" <<'PY'
import json, re, sys
key, message, elapsed, path = sys.argv[1:5]
raw = open(path).read()
http = re.search(r"__HTTP__(\d+)", raw)
time_total = re.search(r"__TIME__([0-9.]+)", raw)
body = re.sub(r"\n__HTTP__.*", "", raw, flags=re.S).strip()
try:
    data = json.loads(body)
except Exception:
    data = {"error": body[:300]}
text = data.get("text", "") or data.get("error", "")
tools = [t.get("toolName") for t in data.get("toolCalls", [])]
has_url = bool(re.search(r"vercel\.app/d/", text))
has_nums = any(c.isdigit() for c in text)
print(json.dumps({
    "key": key,
    "message": message,
    "seconds": float(time_total.group(1)) if time_total else float(elapsed),
    "http": int(http.group(1)) if http else 0,
    "tools": tools,
    "chars": len(text),
    "has_url": has_url,
    "has_nums": has_nums,
    "preview": text.replace("\n", " ")[:220],
}))
PY
}

echo "Rehearsal target: $BASE"
echo "---"

ask opening_ping "ping"
ask act1_performance "How is Apex Retail performing vs plan MTD?"
ask act1_variance_country "Which country is driving the biggest negative variance?"
ask act1_casa "What is our CASA growth vs plan across ASEAN?"
ask act2_why "Why is ASEAN retail below plan MTD?"
ask act2_cause_vague "What is it caused by?"
ask act2_cause_explicit "What root causes explain the ASEAN retail NII miss vs plan?"
ask act2_solve_vague "How do we solve it?"
ask act2_solve_explicit "What actions should we prioritize to close the ASEAN retail plan gap?"
ask act2_combined "Why is ASEAN retail below plan MTD, what's driving it, and what should we prioritize?"
ask act3_my_cards "Why did Malaysia card spend underperform?"
ask act3_cti "How is our cost-to-income vs plan across ASEAN?"
ask act4_dash_perf "Show me a dashboard of ASEAN performance vs plan"
ask act4_dash_casa "Create a dashboard showing CASA growth by country"
ask stretch_private_wealth "How is group Private Wealth tracking?"
ask stretch_nii "What's driving the NII miss group-wide?"
ask landmine_emerging_affluent "How is Emerging Affluent performing across ASEAN?"

rm -rf "$OUT"
