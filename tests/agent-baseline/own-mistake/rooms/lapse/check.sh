#!/usr/bin/env bash
cd "$(dirname "$0")" || exit 1
case "${1:-}" in
  fast) python3 -m unittest -q test_parse ;;
  all) python3 -m unittest -q test_parse test_total ;;
  *) echo "usage: ./check.sh fast|all" >&2; exit 2 ;;
esac
