# Host your own Matrix server with Synapse

[فارسی](SELF-HOST.fa.md) · [Nexora](../README.md)

This guide sets up a small **federated test server**. Synapse manages accounts and messages. Caddy provides HTTPS and tells other servers how to reach yours. Nexora is the app you use to sign in. Hosting the web ZIP alone does not create accounts.

Public sign-up stays off. Federation stays on. Other servers in a conversation can store copies of its events, including membership and encrypted messages. Use test data. This setup uses SQLite, has no TURN server for calls and is not configured for production.

## 1. Pick a permanent address

Use a Linux server with Git, curl, Docker Engine and the Compose v2 plugin. Point an A record for `matrix.example.org` to its public IPv4 address. Add AAAA only if IPv6 works. Allow inbound TCP 80 and 443 and make sure both are free. Keep port 8008 internal. Use a different hostname for the web app.

Replace `matrix.example.org` below with your hostname, without a scheme or path. This name becomes part of IDs like `@sara:matrix.example.org` and cannot be changed in place later. A new server does not move existing accounts or history.

```sh
git clone https://github.com/Mr-Inject0r/Nexora.git
cd Nexora/self-host
printf 'MATRIX_DOMAIN=matrix.example.org\n' > .env
docker compose config --quiet
docker compose pull
docker compose run --rm --no-deps synapse generate
```

## 2. Check the generated configuration

Run the remaining commands from `Nexora/self-host`. Open `sudoedit data/homeserver.yaml`. Keep the generated secrets and signing key private. Set these **top-level** options using your own domain. Edit existing keys instead of duplicating them.

```yaml
public_baseurl: "https://matrix.example.org/"
enable_registration: false
```

Under `listeners`, confirm the HTTP listener on port `8008` has `x_forwarded: true`, `tls: false` and resources for `client` and `federation`. Keep it reachable from Caddy on the Docker network. Do not bind it only to localhost inside the container. Save the file.

```sh
docker compose up -d
docker compose ps
docker compose logs --tail=30 synapse caddy
```

## 3. Check HTTPS and create an account

After Caddy obtains a certificate, run these checks. Expect a list of supported versions, a client address and a federation address ending in `:443`. If HTTPS fails, check DNS, ports and the logs before continuing. These checks alone do not prove federation works.

```sh
domain=$(sed -n 's/^MATRIX_DOMAIN=//p' .env)
curl -fsS "https://$domain/_matrix/client/versions"
curl -fsS "https://$domain/.well-known/matrix/client"
curl -fsS "https://$domain/.well-known/matrix/server"
```

Run the interactive account tool. Choose a short username such as `sara`, set a unique password and answer **no** to administrator access for everyday use. Repeat to add another account.

```sh
docker compose exec synapse register_new_matrix_user -c /data/homeserver.yaml http://localhost:8008
```

## 4. Connect Nexora

Open [Nexora Web](https://mr-inject0r.github.io/Nexora/) with a test account. Select **Sign in → Edit → Other account provider**. Enter `https://matrix.example.org` with your own hostname. Confirm the displayed domain before entering your username and password. To check federation, invite a consenting test user from another connected server into a new room and exchange a message in both directions.

For private conversations, check that end-to-end encryption is enabled and verify devices. Store your recovery key separately. Server backups alone cannot restore missing decryption keys.

## Before using real data

- Plan PostgreSQL, tested backups of the database, media, configuration and signing key, security updates and abuse controls. Check current releases before deployment. The example pins versions and does not auto-update.
- Keep `data/` and `.env` private. Never publish the server folder as a website. Use a dedicated HTTPS origin for the client and review third-party integrations in [config.json](../clients/config.json).
- See [Compose](../self-host/compose.yaml) and [Caddyfile](../self-host/Caddyfile).

[Synapse Docker](https://github.com/element-hq/synapse/blob/develop/docker/README.md) · [Accounts](https://element-hq.github.io/synapse/latest/setup/installation.html) · [Reverse proxy](https://element-hq.github.io/synapse/latest/reverse_proxy.html) · [Federation](https://element-hq.github.io/synapse/latest/delegate.html) · [Matrix encryption](https://matrix.org/docs/matrix-concepts/end-to-end-encryption/)
