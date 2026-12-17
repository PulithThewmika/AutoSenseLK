#!/bin/sh
# Snapshot Jenkins data (job history, build logs, credentials) and keep 7 days.
# Schedule nightly on the server:  crontab -e  ->  0 3 * * * /home/ubuntu/AutoSenseLK/jenkins/backup.sh
# Restore: docker compose down; untar into the jenkins_jenkins-data volume; docker compose up -d
set -e
cd "$(dirname "$0")"
mkdir -p backups
docker run --rm -v jenkins_jenkins-data:/data:ro -v "$PWD/backups:/backup" alpine \
  tar czf "/backup/jenkins-$(date +%F).tgz" -C /data --exclude=./workspace --exclude=./caches .
find backups -name 'jenkins-*.tgz' -mtime +7 -delete
