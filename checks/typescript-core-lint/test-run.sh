#!/usr/bin/env bash
k=${2%/*}; n=${2#*/}; p=0; s=0
for i in 1 2 3 4 5 6 7; do
  if (( i % n == k )); then echo "CASE $i RUN case $i"; echo "CASE $i PASS case $i"; p=$((p+1)); else echo "CASE $i SKIP case $i"; s=$((s+1)); fi
done
echo "SUITE part=$k/$n cases=7 passed=$p failed=0 skipped=$s"
