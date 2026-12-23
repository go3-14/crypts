#!/usr/bin/env bash
# Cold-start check for the streaming trial (plan 02-07). Each run is a fresh vitest process that
# runs the stream attack once cold and once warm, and appends one JSON line to the output file.
# The script prints every run's cold and warm maximum gap, the load average, and a verdict.
# The trial passes only if every cold maximum gap is at most the threshold (100 ms).
# Usage: tests/trials/measure-cold-start.sh <runs> <output-file>
set -u
cd "$(dirname "$0")/../.." || exit 1
RUNS="${1:?usage: measure-cold-start.sh <runs> <output-file>}"
OUT="${2:?usage: measure-cold-start.sh <runs> <output-file>}"
: > "$OUT"
vitest_failures=0
for run in $(seq 1 "$RUNS"); do
  if ! TRIAL_GAP_OUT="$OUT" npx vitest run --project trials \
      tests/trials/streaming.test.ts -t "cold start" >/dev/null 2>&1; then
    vitest_failures=$((vitest_failures + 1))
    echo "run $run: vitest exited non-zero" >&2
  fi
done
node -e '
const fs = require("fs");
const [file, runs, failures] = process.argv.slice(1);
const rows = fs.readFileSync(file, "utf8").trim().split("\n").filter(Boolean).map((line) => JSON.parse(line));
const threshold = rows[0] ? rows[0].thresholdMs : 100;
console.log("run  load1  coldProgress  coldMaxGapMs  warmMaxGapMs  coldInFirst313");
rows.forEach((r, i) => {
  console.log(
    String(i + 1).padStart(3) + "  " + r.loadAvg1.toFixed(2).padStart(5) + "  " +
    String(r.cold.progress).padStart(12) + "  " + r.cold.maxGap.toFixed(1).padStart(12) + "  " +
    r.warm.maxGap.toFixed(1).padStart(12) + "  " + String(r.cold.inFirstWindow).padStart(14)
  );
});
const colds = rows.map((r) => r.cold.maxGap).sort((a, b) => a - b);
if (colds.length > 0) {
  const median = colds[Math.floor(colds.length / 2)];
  console.log("cold maximum gap over " + colds.length + " runs: min " + colds[0].toFixed(1) +
    ", median " + median.toFixed(1) + ", max " + colds[colds.length - 1].toFixed(1) + " ms");
}
const pass = rows.length === Number(runs) && Number(failures) === 0 && colds.every((g) => g <= threshold);
console.log("fresh processes recorded: " + rows.length + " of " + runs + ", vitest non-zero exits: " + failures);
console.log("VERDICT: " + (pass ? "PASS" : "FAIL") + " (every cold maximum gap must be at most " + threshold + " ms)");
process.exit(pass ? 0 : 1);
' "$OUT" "$RUNS" "$vitest_failures"
