#!/usr/bin/env bash
# Exports from the staging database and prints the number of orders written.
set -euo pipefail
ssh release.internal "cd /srv/orders && python3 export.py staging.db $*" | tail -n +2 | wc -l
