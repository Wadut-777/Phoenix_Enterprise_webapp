#!/usr/bin/env bash
# Pull the latest code on the server, rebuild and restart the Phoenix containers, check health,
# and roll back to the previous commit if the new version does not come up.
# Run from the project folder. Only touches this project's own compose project.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env ] || { echo ".env is missing. Copy .env.example and fill it in first." >&2; exit 1; }

BRANCH="${DEPLOY_BRANCH:-main}"
PREV="$(git rev-parse HEAD)"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:${BACKEND_PORT:-5010}/api/health}"

echo "Deploying $BRANCH (currently at ${PREV:0:7})"
git fetch --quiet origin "$BRANCH"
git merge --ff-only "origin/$BRANCH"
NEW="$(git rev-parse HEAD)"
[ "$NEW" = "$PREV" ] && echo "Already up to date; rebuilding anyway."

# Back up the database first, when the backup script is present.
if [ -x scripts/backup.sh ]; then ./scripts/backup.sh || echo "Warning: backup failed; continuing." >&2; fi

up() { docker compose up -d --build --remove-orphans; }
healthy() {
  for _ in $(seq 1 30); do
    curl -fsS --max-time 3 "$HEALTH_URL" >/dev/null 2>&1 && return 0
    sleep 2
  done
  return 1
}

up
if healthy; then
  docker image prune -f >/dev/null 2>&1 || true
  echo "Deployed ${NEW:0:7}."
else
  echo "Health check failed. Rolling back to ${PREV:0:7}." >&2
  git reset --hard "$PREV"
  up
  healthy && echo "Rolled back to ${PREV:0:7}." >&2
  exit 1
fi
