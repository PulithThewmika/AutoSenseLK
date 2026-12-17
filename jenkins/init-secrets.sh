#!/bin/sh
# One-time setup: create jenkins/.env and the controller->agent SSH key. Safe to re-run: never overwrites a value.
set -e
cd "$(dirname "$0")"

mkdir -p secrets
[ -f secrets/agent_key ] || ssh-keygen -q -t ed25519 -N '' -C jenkins-agent -f secrets/agent_key
[ -f .env ] || cp .env.example .env

set_if_empty() {
  grep -q "^$1=." .env && return
  sed -i "/^$1=/d" .env
  echo "$1=$2" >> .env
}
set_if_empty JENKINS_HOST localhost
set_if_empty JENKINS_ADMIN_ID admin
set_if_empty JENKINS_ADMIN_PASSWORD "$(openssl rand -hex 16)"
set_if_empty GITHUB_WEBHOOK_SECRET "$(openssl rand -hex 32)"
set_if_empty JENKINS_AGENT_SSH_PUBKEY "$(cat secrets/agent_key.pub)"

echo "jenkins/.env ready. Fill in anything still blank: JENKINS_HOST, GITHUB_USER, GITHUB_TOKEN."
