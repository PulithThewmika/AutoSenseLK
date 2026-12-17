# Build agent: the controller connects over SSH; pipeline stages run as containers on the `docker` (dind) service.
# ponytail: floating agent tag; pin it like the controller once you upgrade on purpose
FROM jenkins/ssh-agent:latest-jdk21

COPY --from=docker:cli /usr/local/bin/docker /usr/local/bin/docker
