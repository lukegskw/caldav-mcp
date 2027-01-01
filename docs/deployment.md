# Deployment and Installation Guide

## Prerequisites

- **iCloud Calendar:** an Apple Account with Calendar and two-factor authentication
  enabled, plus an [app-specific password](https://support.apple.com/en-us/102654).
- **Generic CalDAV (Radicale, Baikal, Nextcloud, Fastmail, etc.):** your CalDAV
  endpoint URL (`CALDAV_URL`), username, and password (or app password).
- **Runtime:** Docker and Docker Compose for containers, Node.js 22+ for `npx`, or
  Claude Desktop for the one-click `.mcpb` bundle.
- `pnpm` is required only when building from source. Corepack and CI use the version
  pinned in `package.json`.

## Node.js requirements

| Use                                   | Node.js                                                            |
| ------------------------------------- | ------------------------------------------------------------------ |
| Claude Desktop extension (`.mcpb`)    | None to install; Claude Desktop uses its built-in Node.js          |
| `npx` or a global npm install         | 22 LTS or newer; CI tests 22 and 24                                |
| Docker image                          | None to install; the image ships Node.js 26                        |
| Building from source and contributing | 22.13 or newer, required by ESLint 10 and Vitest 5; 24 recommended |

`engines.node` in `package.json` is `>=22`. Node.js 20 reached end of life in April 2026
and is not supported; npm prints an `EBADENGINE` warning on older versions. Check the
version your MCP client will use with `node --version`. Desktop clients may use a
different `node` than your terminal, so if a client cannot start the server, point it at
the absolute path of a Node.js 22+ `npx` (`command -v npx` on macOS/Linux, `where npx`
on Windows).

## npm / npx

No global install or repository clone is required. MCP clients can launch the latest
published package directly:

```sh
CALDAV_USERNAME='user@example.com' \
CALDAV_PASSWORD='xxxx-xxxx-xxxx-xxxx' \
npx --yes @lukegskw/caldav-mcp@latest
```

The command waits for MCP messages on stdin and normally prints nothing to stdout. For
reproducible environments, replace `latest` with an exact published version such as
`0.3.0`.

## Docker Compose

The recommended container deployment uses the published multi-architecture image:

```text
ghcr.io/lukegskw/caldav-mcp:latest
```

Download the Compose example:

```sh
curl -O https://raw.githubusercontent.com/lukegskw/caldav-mcp/main/compose.example.yaml
```

For iCloud Calendar, provide your Apple Account email and app-specific password, then
start the service:

```sh
export CALDAV_USERNAME='user@example.com'
export CALDAV_PASSWORD='xxxx-xxxx-xxxx-xxxx'
docker compose -f compose.example.yaml up -d
```

For Radicale, Baikal, Nextcloud, Fastmail, or another RFC 4791 CalDAV server:

```sh
export CALDAV_PROVIDER='generic'
export CALDAV_URL='https://caldav.example.com/dav/'
export CALDAV_USERNAME='alice'
export CALDAV_PASSWORD='app-password'
docker compose -f compose.example.yaml up -d
```

To publish a different host port, set `CALDAV_MCP_PUBLISHED_PORT`:

```sh
export CALDAV_MCP_PUBLISHED_PORT=18100
docker compose -f compose.example.yaml up -d
```

The `latest` tag follows the newest stable release. Stable releases also publish an
exact tag (such as `0.3.0`) and a minor-series tag (such as `0.3`). `compose.example.yaml`
pins `latest` by digest so deployments are reproducible.

The Streamable HTTP endpoint is available at:

```text
http://<host>:8100/mcp
```

No persistent volume is required; calendar data remains on your CalDAV server. Check
container state and logs with:

```sh
docker compose -f compose.example.yaml ps
docker compose -f compose.example.yaml logs caldav-mcp
```

The container should report `healthy`. The TCP healthcheck validates the server process,
not CalDAV credentials.

## Docker run

The same hardened container configuration can be started directly:

```sh
docker run -d \
  --name caldav-mcp \
  --restart unless-stopped \
  --read-only \
  --user 10001:10001 \
  --cap-drop ALL \
  --security-opt no-new-privileges:true \
  --tmpfs /tmp:size=16m,mode=1777 \
  -e CALDAV_PROVIDER=icloud \
  -e CALDAV_USERNAME \
  -e CALDAV_PASSWORD \
  -e CALDAV_MCP_TRANSPORT=streamable-http \
  -e CALDAV_MCP_HOST=0.0.0.0 \
  -p 8100:8100 \
  ghcr.io/lukegskw/caldav-mcp:latest
```

## Build the container from source

Building locally is optional. Prefer the published image unless you need to modify or
audit the container build:

```sh
git clone https://github.com/lukegskw/caldav-mcp.git
cd caldav-mcp
docker buildx build --load -t caldav-mcp:local .
```

## Local Node.js installation

Building from source requires Node.js 22.13 or newer; Node.js 24 is recommended.
Builds and typechecks use TypeScript 7 (`@typescript/native`), while `typescript`
aliases `@typescript/typescript6` for ESLint.

```sh
git clone https://github.com/lukegskw/caldav-mcp.git
cd caldav-mcp
pnpm install --frozen-lockfile
cp .env.example .env
pnpm build
pnpm start -- --transport stdio
```

In `stdio` mode, stdout is reserved exclusively for MCP messages. To run Streamable HTTP
locally:

```sh
CALDAV_MCP_TRANSPORT=streamable-http pnpm start
```
