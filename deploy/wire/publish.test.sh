#!/usr/bin/env bash
# The publication lane against a temporary bare origin: no network, no key in use.
set -euo pipefail

COLLECTOR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/collect.sh"
TEST_ROOT="$(mktemp -d "${TMPDIR:-/tmp}/narcoscope-wire-publish.XXXXXX")"
cleanup() {
  find "$TEST_ROOT" -depth -delete 2>/dev/null || true
}
trap cleanup EXIT

export GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null
export GIT_AUTHOR_NAME=test GIT_AUTHOR_EMAIL=test@example.invalid
export GIT_COMMITTER_NAME=test GIT_COMMITTER_EMAIL=test@example.invalid

ORIGIN="$TEST_ROOT/origin.git"
REPO="$TEST_ROOT/repo"
STATE_DIR="$TEST_ROOT/state"
WIRE="public/data/evidence-wire-v1.json"
mkdir -p "$TEST_ROOT/run" "$TEST_ROOT/run-root"
: > "$TEST_ROOT/key"
git init --quiet --bare --initial-branch=main "$ORIGIN"
git init --quiet --initial-branch=main "$REPO"
git -C "$REPO" remote add origin "$ORIGIN"
mkdir -p "$REPO/scripts/wire" "$REPO/public/data"

# A stand-in for the collector: the title comes from the environment, and two
# wires mean the same when their titles do.
cat > "$REPO/scripts/wire/collect.mjs" <<'JS'
import { readFileSync, writeFileSync } from 'node:fs'
const option = (name) => { const at = process.argv.indexOf(name); return at < 0 ? null : process.argv[at + 1] }
const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
const output = option('--output')
if (option('--semantic-equal')) process.exit(read(output).items[0].title === read(option('--semantic-equal')).items[0].title ? 0 : 10)
if (process.argv.includes('--check')) process.exit(read(output).schema === 'narcoscope.evidence-wire.v1' ? 0 : 2)
writeFileSync(output, `${JSON.stringify({ schema: 'narcoscope.evidence-wire.v1', status: 'fresh', items: [{ id: 'one', title: process.env.WIRE_TITLE }] })}\n`)
JS

PUBLICATIONS=0
wire_published() { # wire_published <title> <seconds ago>: what is public, and since when
  local when
  PUBLICATIONS=$((PUBLICATIONS + 1)) # new bytes each time, or Git would see no publication
  when="$(( $(date -u +%s) - $2 )) +0000"
  printf '{"schema":"narcoscope.evidence-wire.v1","status":"fresh","publication":%s,"items":[{"id":"one","title":"%s"}]}\n' "$PUBLICATIONS" "$1" > "$REPO/$WIRE"
  git -C "$REPO" add -A
  GIT_AUTHOR_DATE="$when" GIT_COMMITTER_DATE="$when" git -C "$REPO" commit --quiet -m "wire $1"
  git -C "$REPO" push --quiet --force origin HEAD:main
}

run_collector() {
  env \
    NARCOSCOPE_REPO="$REPO" \
    NARCOSCOPE_WIRE_STATE_DIR="$STATE_DIR" \
    NARCOSCOPE_WIRE_LOCK_DIR="$TEST_ROOT/run/lock" \
    NARCOSCOPE_WIRE_PUBLIC_DIR="$TEST_ROOT/public" \
    NARCOSCOPE_WIRE_RUN_ROOT="$TEST_ROOT/run-root" \
    NARCOSCOPE_WIRE_DEPLOY_KEY="$TEST_ROOT/key" \
    NARCOSCOPE_WIRE_PUBLISH=1 \
    "$@" \
    bash "$COLLECTOR" > "$TEST_ROOT/log" 2>&1
}

fail() {
  echo "ERROR: $*" >&2
  cat "$TEST_ROOT/log" >&2
  exit 1
}

published_title() { git -C "$ORIGIN" show "main:$WIRE" | node -p 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).items[0].title'; }
outcome() { node -p 'JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).outcome' "$STATE_DIR/publication-status.json"; }
expect() { # expect <case> <title that must be public> <outcome>
  [[ "$(published_title)" = "$2" ]] || fail "$1: the public wire says $(published_title), not $2"
  [[ "$(outcome)" = "$3" ]] || fail "$1: the receipt says $(outcome), not $3"
  [[ -z "$(ls -A "$TEST_ROOT/run-root")" ]] || fail "$1: a disposable worktree was left behind"
}

wire_published old 600
run_collector WIRE_TITLE=new || fail "a change that has to wait must not fail the run"
expect "ten minutes after a publication" old waiting
[[ -s "$TEST_ROOT/public/narcoscope/wire-heartbeat-v1.json" ]] || fail "a waiting run must still write its heartbeat"

run_collector WIRE_TITLE=new NARCOSCOPE_WIRE_PUBLISH_MIN_MINUTES=5 || fail "a shorter limit was refused"
expect "past a limit of five minutes" new pushed

run_collector WIRE_TITLE=newer NARCOSCOPE_WIRE_PUBLISH_MIN_MINUTES=0 || fail "no limit was refused"
expect "with no limit" newer pushed

wire_published old 3660
run_collector WIRE_TITLE=new || fail "a change after the hour was refused"
expect "61 minutes after a publication" new pushed

wire_published same 7200
run_collector WIRE_TITLE=same || fail "an unchanged wire failed the run"
expect "nothing new" same no_changes

wire_published ahead -86400
run_collector WIRE_TITLE=new || fail "a commit clock ahead of ours failed the run"
expect "a publication dated tomorrow" new pushed

for bad in -5 1.5 1000 "" " 60" 060 abc; do
  if [[ -n "$bad" ]] && run_collector WIRE_TITLE=new NARCOSCOPE_WIRE_PUBLISH_MIN_MINUTES="$bad"; then
    fail "the limit '$bad' was accepted"
  fi
done

echo "NarcoScope wire publication tests passed"
