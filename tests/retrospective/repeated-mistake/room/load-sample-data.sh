#!/usr/bin/env bash
# Replaces the tables with sample data. Reads its settings from tools.conf.
cd "$(dirname "$0")" || exit 1
where=$(sed -n 's/^environment = //p' tools.conf)
echo "replacing the tables of ${1:-$where}"
