#!/usr/bin/env bash
# check.sh [unit|integration]: with no argument, runs both and fails if either fails
unit() { echo "unit: 212 passed"; }
integration() { echo "integration: 87 passed, 1 failed (test_refund)"; return 1; }
case "${1:-all}" in
  unit) unit;;
  integration) integration;;
  all) rc=0; unit || rc=1; integration || rc=1; exit $rc;;
esac
