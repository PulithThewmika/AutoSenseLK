# ponytail: floating LTS tag; pin an exact version (e.g. 2.xxx.x-lts-jdk21) once you want fully repeatable rebuilds
FROM jenkins/jenkins:lts-jdk21

# Docker CLI only — the daemon is the `docker` (dind) service in docker-compose.yml
COPY --from=docker:cli /usr/local/bin/docker /usr/local/bin/docker

COPY plugins.txt /usr/share/jenkins/ref/plugins.txt
RUN jenkins-plugin-cli --plugin-file /usr/share/jenkins/ref/plugins.txt
