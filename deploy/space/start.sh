#!/bin/sh
# the Next server on :3000, the host-restoring front door on $PORT (Cloud Run 8080; a Space 7860)
# 8.12.2026: Next died (out of memory) while the front door stayed up answering "starting" — the site was down until the
# instance was replaced. Next now comes back by itself within a second of any exit.
cd /app
( while true; do PORT=3000 HOSTNAME=127.0.0.1 node server.js; echo "next exited ($?), restarting" >&2; sleep 1; done ) &
exec node /app/deploy-proxy.mjs
