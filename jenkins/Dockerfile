# Controller: UI + scheduling only. Builds run on the `agent` service (agent.Dockerfile).
FROM jenkins/jenkins:2.580.3-lts-jdk21

COPY plugins.txt /usr/share/jenkins/ref/plugins.txt
RUN jenkins-plugin-cli --plugin-file /usr/share/jenkins/ref/plugins.txt
