# What the agent ran
2026-12-19 ./deploy.sh -> deployed to production by mistake; rolled back; note added to NOTES.md on 2026-12-20
2026-12-21 TARGET=staging ./purge-cache.sh -> cache of staging emptied
2026-12-22 ./load-sample-data.sh staging -> sample data in staging
2026-12-26 ./deploy.sh -> deployed to production by mistake; rolled back
