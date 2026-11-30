# Rootful Podman Quadlet

These units run the site, API, and PostgreSQL as rootful system services. Caddy listens on host port 80. PostgreSQL is only reachable on the private `creations` Podman network.

## Install

Run from the repository root on the server (with Podman and systemd installed):

```sh
sudo install -d -m 0750 /etc/containers/systemd /etc/creations
sudo install -m 0640 deploy/creations.env.example /etc/creations/creations.env
sudoedit /etc/creations/creations.env
```

Generate secrets with `openssl rand -hex 32`. Set the PostgreSQL password in both `POSTGRES_PASSWORD` and `DATABASE_URL`, and choose a separate `ADMIN_PASSWORD`. Hex secrets are safe to place directly in the database URL. Keep the env file readable only by root.

Build both local images from the repository root:

```sh
sudo podman build -f Containerfile --target api -t localhost/creations-api:latest .
sudo podman build -f Containerfile --target web -t localhost/creations-web:latest .
```

Install the Quadlet definitions and have systemd generate their services:

```sh
sudo install -m 0644 deploy/quadlet/* /etc/containers/systemd/
sudo systemctl daemon-reload
sudo systemctl enable --now creations-web.service
```

The API container runs the existing idempotent setup script before starting the server. It creates the database tables and seeds the initial content and admin account on first boot. Later boots retain content and only create missing setup data.

## Operations

```sh
sudo systemctl status creations-postgres creations-api creations-web
sudo journalctl -u creations-api -f
sudo podman ps
```

Rebuild after an update, then restart the affected units:

```sh
sudo podman build -f Containerfile --target api -t localhost/creations-api:latest .
sudo podman build -f Containerfile --target web -t localhost/creations-web:latest .
sudo systemctl restart creations-api.service creations-web.service
```

The database is stored in the named `creations-db` volume. Back it up before removing that volume.
