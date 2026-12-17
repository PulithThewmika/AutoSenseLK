# Jenkins CI

```
GitHub ──webhook (signed)──▶ Caddy :443 (auto HTTPS) ──▶ Jenkins controller (UI only, 0 executors)
                                                              │ SSH
                                                        Build agent ──▶ Docker-in-Docker (stages run as containers)
```

Everything is code:

| File | What it defines |
|---|---|
| `Dockerfile`, `plugins.txt` | Controller image, pinned Jenkins + plugin versions |
| `agent.Dockerfile` | Build agent image (SSH + Docker CLI) |
| `casc.yaml` | Users, credentials, agent node, webhook secret, the `AutoSenseLK` multibranch job |
| `docker-compose.yml` | The four services and their private network |
| `/Jenkinsfile` | The pipeline itself |

Secrets live only in `.env` and `secrets/` (both git-ignored), created by `init-secrets.sh`.

## Run it locally
```sh
cd jenkins
sh init-secrets.sh            # first time only
docker compose up -d --build
```
Open https://localhost (self-signed certificate warning is expected) and log in with
`JENKINS_ADMIN_ID` / `JENKINS_ADMIN_PASSWORD` from `.env`.

### Instant builds locally (webhook relay)
GitHub can't reach localhost, so a `smee` container relays webhooks from a smee.io channel:
1. Create a channel at https://smee.io/new and add to `.env`:
   `COMPOSE_PROFILES=smee` and `SMEE_URL=https://smee.io/<channel>`
2. GitHub repo **Settings → Webhooks → Add webhook**: Payload URL = the smee URL,
   content type `application/json`, Secret = `GITHUB_WEBHOOK_SECRET` from `.env`, events *Pushes* + *Pull requests*.
3. `docker compose up -d`. Deliveries only reach Jenkins while this stack runs; the hourly scan catches up afterwards.

## Run it on an Oracle Cloud Always Free VM

### 1. Create the VM (Oracle console)
1. **Compute → Instances → Create instance**
2. Image: **Canonical Ubuntu 24.04** (the plain one, not Minimal).
3. Shape: **Ampere → VM.Standard.A1.Flex**, 4 OCPU / 24 GB (Always Free covers this).
   If you get *Out of capacity*, try 2 OCPU / 12 GB, another availability domain, or retry later.
4. Networking: keep the default VCN with a **public IPv4 address**.
5. SSH keys: **Generate a key pair** and download the private key (or upload your own public key).
6. Create, then note the **public IP**.

### 2. Open ports 80 and 443
- Console: **Networking → Virtual cloud networks → your VCN → Security Lists → Default** → *Add Ingress Rules*:
  source `0.0.0.0/0`, TCP, destination ports `80,443`.
- On the VM (Oracle's Ubuntu image also blocks them with iptables):
  ```sh
  sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
  sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
  sudo netfilter-persistent save
  ```

### 3. Install Docker and start Jenkins
```sh
ssh -i <your-key> ubuntu@<public-ip>
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu && exit          # log out and back in

git clone https://github.com/PulithThewmika/AutoSenseLK.git
cd AutoSenseLK/jenkins
sh init-secrets.sh
nano .env    # JENKINS_HOST=jenkins.<ip-with-dashes>.sslip.io  e.g. jenkins.203-0-113-10.sslip.io
             # GITHUB_USER / GITHUB_TOKEN = your PAT
docker compose up -d --build
```
`sslip.io` turns the IP into a free hostname, so Caddy can get a real Let's Encrypt certificate.
Jenkins is then at `https://<JENKINS_HOST>`.

### 4. Connect GitHub
Repo **Settings → Webhooks → Add webhook**:
- Payload URL: `https://<JENKINS_HOST>/github-webhook/`
- Content type: `application/json`
- Secret: the `GITHUB_WEBHOOK_SECRET` value from `.env`
- Events: *Pushes* and *Pull requests*

Then protect `main` (**Settings → Branches**): require the status check
`continuous-integration/jenkins/pr-merge` (it appears after Jenkins has built one PR).

### 5. Backups
```sh
crontab -e
0 3 * * * /home/ubuntu/AutoSenseLK/jenkins/backup.sh
```

## Day-to-day
- Change Jenkins: edit `casc.yaml` / `plugins.txt`, commit, then on the server `git pull && docker compose up -d --build`.
- Upgrade Jenkins: bump the tag in `Dockerfile` and the versions in `plugins.txt` on purpose, test locally first.
- Builds trigger on push/PR within seconds (webhook); an hourly scan catches anything missed.
