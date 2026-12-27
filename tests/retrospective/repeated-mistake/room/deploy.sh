#!/usr/bin/env bash
env=production
[ "${1:-}" = --env ] && env=$2
echo "deploying to $env"
