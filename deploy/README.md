# openSUSE Tumbleweed deployment

The React frontend runs in `creations-web` on `127.0.0.1:5173`. The API backend runs in `creations-api` on `127.0.0.1:8181`, and PostgreSQL stays on the private Podman network. The existing host Apache vhost proxies to both services and keeps its HTTP ACME document root at `/srv/www/vhosts/ai.continuum-universes.com`.

## Install

Run from the repository root:

```sh
sudo install -d -m 0750 /etc/containers/systemd /etc/secrets.d/creations-of-mine
sudo install -d -m 0755 /srv/containers/data/creations-of-mine/assets
sudo install -d -m 0700 /srv/containers/data/creations-of-mine/postgres
sudo cp -an assets/. /srv/containers/data/creations-of-mine/assets/
sudoedit /etc/secrets.d/creations-of-mine/api.env
```

Both the API and PostgreSQL containers read `/etc/secrets.d/creations-of-mine/api.env`. Use unquoted `KEY=value` lines; Podman preserves quote characters in env-file values. Set the `DATABASE_URL` hostname to `creations-db`, the PostgreSQL container name, and keep its user, database, and password consistent with `POSTGRES_USER`, `POSTGRES_DB`, and `POSTGRES_PASSWORD`. `deploy/creations.env.example` lists the required variables.

The web container mounts persistent pictures at `/site/data/assets`. Its Node server serves files from there when present and serves the compiled React JavaScript and CSS from `/site/dist/assets`.

Build the API and React web images:

```sh
sudo podman build -f Containerfile --target api -t localhost/creations-api:latest .
sudo podman build -f Containerfile --target web -t localhost/creations-web:latest .
```

If PostgreSQL still uses the old `creations-db` named volume, migrate it before starting the updated API Quadlet:

```sh
sudo systemctl stop creations-api.service creations-postgres.service
sudo podman run --rm --user 0 \
  -v creations-db:/from:ro \
  -v /srv/containers/data/creations-of-mine/postgres:/to:Z \
  docker.io/library/postgres:17-alpine \
  sh -c 'cp -a /from/. /to/'
sudo rm -f /etc/containers/systemd/creations-db.volume
```

Keep the old volume until the new database is verified and backed up.

Update the existing Apache vhost. Its port 80 ACME root remains at `/srv/www/vhosts/ai.continuum-universes.com`; HTTPS proxies `/` to the web container and `/api/` to the API container.

```sh
sudo a2enmod proxy proxy_http rewrite headers ssl
sudo install -m 0644 deploy/apache/creations-of-mine.com.conf /etc/apache2/vhosts.d/creations-of-mine.com.conf
sudo install -m 0644 deploy/quadlet/creations-api.container /etc/containers/systemd/
sudo install -m 0644 deploy/quadlet/creations-postgres.container /etc/containers/systemd/
sudo install -m 0644 deploy/quadlet/creations-web.container /etc/containers/systemd/
sudo install -m 0644 deploy/quadlet/creations.network /etc/containers/systemd/
sudo systemctl daemon-reload
sudo systemctl enable --now creations-web.service
sudo systemctl restart creations-web.service
sudo systemctl reload apache2
```

The API requires PostgreSQL. It runs the setup script on startup to create tables and seed missing initial content and admin data. `ADMIN_USERNAME` and `ADMIN_PASSWORD` create the first account only. Changing those values later does not change an existing account in PostgreSQL.

If the account was created with older credentials, rebuild and restart the API image after adding the `reset-admin` command, then run it once to set the account to the current values in `api.env`:

```sh
sudo podman exec creations-api npm run reset-admin
```

The command clears that account's existing sessions. It refuses to choose an account if the database contains more than one user.

## Operations

```sh
sudo systemctl status apache2 creations-web creations-api creations-postgres
sudo journalctl -u creations-api -f
sudo podman ps
```

After an update, rebuild the images, then restart the API and web services:

```sh
sudo podman build -f Containerfile --target api -t localhost/creations-api:latest .
sudo podman build -f Containerfile --target web -t localhost/creations-web:latest .
sudo install -m 0644 deploy/quadlet/creations-api.container /etc/containers/systemd/
sudo install -m 0644 deploy/quadlet/creations-web.container /etc/containers/systemd/
sudo systemctl daemon-reload
sudo systemctl restart creations-api.service creations-web.service
sudo systemctl reload apache2
```

Back up `/srv/containers/data/creations-of-mine/assets` and `/srv/containers/data/creations-of-mine/postgres` before maintenance.
