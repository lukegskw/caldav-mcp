# CalDAV MCP Server (iCloud & Self-Hosted CalDAV)

[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![CI](https://github.com/lukegskw/caldav-mcp/actions/workflows/container.yml/badge.svg)](https://github.com/lukegskw/caldav-mcp/actions/workflows/container.yml)
[![npm](https://img.shields.io/npm/v/@lukegskw/caldav-mcp?logo=npm)](https://www.npmjs.com/package/@lukegskw/caldav-mcp)
[![npm downloads](https://img.shields.io/npm/dm/@lukegskw/caldav-mcp?logo=npm)](https://www.npmjs.com/package/@lukegskw/caldav-mcp)
[![Container](https://img.shields.io/badge/GHCR-amd64%20%7C%20arm64-2496ED?logo=docker&logoColor=white)](https://github.com/lukegskw/caldav-mcp/pkgs/container/caldav-mcp)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-5A67D8)](https://registry.modelcontextprotocol.io/?q=io.github.lukegskw%2Fcaldav-mcp)
[![Glama MCP Server](https://glama.ai/mcp/servers/lukegskw/caldav-mcp/badges/score.svg)](https://glama.ai/mcp/servers/lukegskw/caldav-mcp)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**CalDAV MCP Server** is a cross-platform (Linux, Docker, macOS, Windows) Model Context
Protocol server for managing **iCloud Calendar** and **RFC 4791 CalDAV** servers
(**Radicale**, **Baikal**, **Nextcloud**, **Fastmail**, etc.) — built for lossless
RFC 5545 patching, ETag concurrency protection, native multi-`VALARM` reminders, and
Apple Calendar travel time.

Unlike macOS-only AppleScript wrappers, it talks directly over CalDAV and works with any
MCP client supporting `stdio` or Streamable HTTP. **iCloud Calendar** is manually
validated and **Radicale** is integration-tested in CI on every commit and release.

This independent project is not affiliated with, authorized, sponsored, or approved by
Apple Inc. Apple and iCloud are trademarks of their respective owner.

![CalDAV MCP Server overview](https://raw.githubusercontent.com/lukegskw/caldav-mcp/main/docs/assets/social-preview.png)

## Quick start

Create an [Apple app-specific password](https://support.apple.com/en-us/102654), then
pick your client:

[![Install in Claude Desktop](https://img.shields.io/badge/Claude_Desktop-Download_.mcpb-D97757?style=for-the-badge&logo=claude&logoColor=white)](https://github.com/lukegskw/caldav-mcp/releases/latest/download/caldav-mcp.mcpb)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-Install_MCP-0098FF?style=for-the-badge&logo=visualstudiocode&logoColor=white)](https://vscode.dev/redirect/mcp/install?name=icloud-calendar&inputs=%5B%7B%22id%22%3A%22caldav_username%22%2C%22type%22%3A%22promptString%22%2C%22description%22%3A%22Apple%20Account%20email%22%7D%2C%7B%22id%22%3A%22caldav_password%22%2C%22type%22%3A%22promptString%22%2C%22description%22%3A%22Apple%20app-specific%20password%22%2C%22password%22%3Atrue%7D%5D&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22--yes%22%2C%22%40lukegskw%2Fcaldav-mcp%40latest%22%5D%2C%22env%22%3A%7B%22CALDAV_USERNAME%22%3A%22%24%7Binput%3Acaldav_username%7D%22%2C%22CALDAV_PASSWORD%22%3A%22%24%7Binput%3Acaldav_password%7D%22%7D%7D)
[![Install in Cursor](https://img.shields.io/badge/Cursor-Install_MCP-111111?style=for-the-badge&logo=cursor&logoColor=white)](https://cursor.com/install-mcp?name=icloud-calendar&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyItLXllcyIsIkBsdWtlZ3Nrdy9jYWxkYXYtbWNwQGxhdGVzdCJdLCJlbnYiOnsiQ0FMREFWX1VTRVJOQU1FIjoidXNlckBleGFtcGxlLmNvbSIsIkNBTERBVl9QQVNTV09SRCI6Inh4eHgteHh4eC14eHh4LXh4eHgifX0%3D)

- **Claude Desktop (one click, no Node.js install):** download
  [`caldav-mcp.mcpb`](https://github.com/lukegskw/caldav-mcp/releases/latest/download/caldav-mcp.mcpb),
  open it with Claude Desktop, and enter your Apple Account email and app-specific
  password. See [Claude Desktop extension](#claude-desktop-extension-recommended).
- **Claude Code plugin:** run `/plugin marketplace add lukegskw/caldav-mcp` then
  `/plugin install caldav-mcp@caldav-mcp`. See [Claude Code](#claude-code).
- **Gemini CLI extension:** run
  `gemini extensions install https://github.com/lukegskw/caldav-mcp --auto-update`.
- **Any other `stdio` client:** install [Node.js 22 or newer](#nodejs-requirements) and
  add this server to your MCP client JSON configuration:

```json
{
  "mcpServers": {
    "icloud-calendar": {
      "command": "npx",
      "args": ["--yes", "@lukegskw/caldav-mcp@latest"],
      "env": {
        "CALDAV_USERNAME": "user@example.com",
        "CALDAV_PASSWORD": "xxxx-xxxx-xxxx-xxxx"
      }
    }
  }
}
```

Restart the client and confirm that it lists six calendar tools. See
[client-specific setup](#mcp-client-setup) and [Docker deployment](#docker-compose)
below. Keep the configuration file private because it contains the app-specific
password.

## Why this server?

Naive CalDAV wrappers regenerate `.ics` payloads from scratch, silently stripping
Apple metadata, time zones, extra reminders, or concurrent edits from your devices.
This server is built around strict RFC 5545 and security invariants:

| Concern                       | How `@lukegskw/caldav-mcp` handles it                                                                                                                       |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Data loss on edits**        | Patches the existing iCalendar resource in place — preserving unknown properties, Apple extensions, `VTIMEZONE`, recurrence exceptions, and omitted alarms. |
| **Concurrent edits**          | Enforces optimistic concurrency with `ETag` checks and opaque resource IDs instead of assuming filenames equal event UIDs.                                  |
| **Agent blast radius**        | Supports a fail-closed calendar allowlist (`CALDAV_ALLOWED_CALENDAR_IDS`) so an AI client can be scoped to a single dedicated or shared calendar.           |
| **Apple Calendar fidelity**   | Supports multiple `VALARM` reminders per event with Apple alarm extensions and native travel time (`X-APPLE-TRAVEL-DURATION`).                              |
| **Cross-platform & hardened** | Runs on Linux, Docker (`--read-only`, non-root, pinned digests), macOS, and Windows with no database, no telemetry, and redacted logs.                      |

## Provider compatibility

| Provider                                                           | `CALDAV_PROVIDER`    | Status                        | Notes                                                                                                                            |
| ------------------------------------------------------------------ | -------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Apple iCloud Calendar**                                          | `icloud` _(default)_ | Official (manually validated) | Uses `https://caldav.icloud.com`, emits Apple alarm extensions and `X-APPLE-TRAVEL-DURATION`. Requires an app-specific password. |
| **Radicale**                                                       | `generic`            | Official (CI-validated)       | Integration-tested on every commit and release (`CRUD`, `ETag` conflicts, `RRULE`, all-day, multi-`VALARM`, allowlist).          |
| **Nextcloud, Baikal, Fastmail, Synology & other RFC 4791 servers** | `generic`            | Supported via standard CalDAV | Set `CALDAV_PROVIDER=generic` and `CALDAV_URL`. Omits Apple-only alarm extensions.                                               |

Running this server against another CalDAV provider? Share your setup or report
provider-specific quirks in the
[Provider Compatibility Matrix discussion](https://github.com/lukegskw/caldav-mcp/discussions/93).

## Navigation

- [Why this server?](#why-this-server)
- [Provider compatibility](#provider-compatibility)
- [About](#about)
- [Features](#features)
- [MCP tools](#mcp-tools)
- [Tech stack](#tech-stack)
- [Installation](#installation)
- [Configuration](#configuration)
- [MCP client setup](#mcp-client-setup)
- [Glama MCP directory](#glama-mcp-directory)
- [Verification](#verification)
- [Limitations](#limitations)
- [Contributing](#contributing)
- [Releasing](#releasing)

## About

The server connects one configured account to iCloud through CalDAV. It discovers the
account's calendars and exposes normalized read and write operations through MCP.

Updates preserve the complete iCalendar resource, including unknown properties, Apple
extensions, `VTIMEZONE`, recurrence exceptions, and alarms omitted from a patch. Writes
use opaque resource identifiers and ETags instead of assuming that a CalDAV filename
matches an event UID.

Calendar resources are processed in memory. The server has no telemetry and no
application database, and raw iCalendar is returned only when explicitly requested.

## Features

- Discovers calendars available to the configured iCloud account.
- Lists events in semi-open time ranges and expands recurring occurrences.
- Creates timed, all-day, and recurring events.
- Supports zero, one, or multiple display alarms per event.
- Reads and writes Apple Calendar travel time (`X-APPLE-TRAVEL-DURATION`).
- Emits the Apple alarm extensions expected by iCloud Calendar.
- Reads events by opaque resource ID or by calendar ID and UID.
- Applies partial updates while preserving omitted and unknown iCalendar data.
- Uses ETags for optimistic concurrency on updates and deletions.
- Rejects isolated recurrence mutations instead of changing the complete series.
- Redacts credentials, raw calendar content, and CalDAV paths from logs and errors.
- Runs as a non-root container with a read-only root filesystem configuration.
- Supports `stdio` and Streamable HTTP MCP transports.

## MCP tools

### `list_calendars`

Lists the calendars discovered for the configured account. Each result includes an
opaque `calendar_id`, display name, description, timezone, and best-effort write status.

### `list_events`

Lists events in a semi-open interval and expands recurring occurrences. The maximum
range is 366 days, the default page size is 100, and the maximum page size is 500.
Results use a deterministic chronological order. Pagination cursors are opaque and
do not represent a snapshot when events are modified during traversal.

Example input:

```json
{
  "calendar_id": "opaque-calendar-id",
  "start": "2026-09-01T00:00:00Z",
  "end": "2026-10-01T00:00:00Z",
  "timezone": "Europe/Berlin",
  "limit": 100
}
```

### `get_event`

Reads an event by `resource_id`, or by a `calendar_id` and UID pair. Raw iCalendar is
excluded by default and can be requested with `include_raw_ical: true` for controlled
diagnostics.

### `create_event`

Creates an event and reads back the representation stored by the server.

Timed event with two alarms:

```json
{
  "calendar_id": "opaque-calendar-id",
  "summary": "Buy Shinkansen tickets",
  "start": {
    "date_time": "2026-09-06T03:00:00+02:00",
    "timezone": "Europe/Berlin"
  },
  "end": {
    "date_time": "2026-09-06T03:30:00+02:00",
    "timezone": "Europe/Berlin"
  },
  "description": "Smart-EX",
  "location": null,
  "alarms": [
    { "minutes_before": 1440, "action": "DISPLAY" },
    { "minutes_before": 0, "action": "DISPLAY" }
  ],
  "rrule": null
}
```

All-day event with an exclusive end date:

```json
{
  "calendar_id": "opaque-calendar-id",
  "summary": "Trip",
  "start": { "date": "2026-09-06" },
  "end": { "date": "2026-09-08" },
  "alarms": []
}
```

Recurring events accept an RFC 5545 rule without the `RRULE:` prefix:

```json
{
  "calendar_id": "opaque-calendar-id",
  "summary": "Weekly planning",
  "start": {
    "date_time": "2026-09-07T09:00:00+02:00",
    "timezone": "Europe/Berlin"
  },
  "end": {
    "date_time": "2026-09-07T09:30:00+02:00",
    "timezone": "Europe/Berlin"
  },
  "rrule": "FREQ=WEEKLY;BYDAY=MO;COUNT=10"
}
```

Timed event with 30 minutes of Apple Calendar travel time:

```json
{
  "calendar_id": "opaque-calendar-id",
  "summary": "Dentist",
  "start": {
    "date_time": "2026-10-05T10:00:00+02:00",
    "timezone": "Europe/Amsterdam"
  },
  "end": {
    "date_time": "2026-10-05T10:30:00+02:00",
    "timezone": "Europe/Amsterdam"
  },
  "travel_minutes": 30
}
```

`travel_minutes` sets a fixed travel duration before the event. In this example,
travel starts at 09:30 and the appointment stays at 10:00–10:30. The server accepts
whole minutes from 1 to 1,440 for timed events; omit the field or use `null` when
creating an event without travel time. It does not calculate routes or change
the event's start, end, or alarms.

The duration is stored in Apple's `X-APPLE-TRAVEL-DURATION` extension. Display in
other calendar clients depends on their support for that extension. Returned
events include `travel_minutes`, rounded to the nearest whole minute, or `null`
when the duration is missing, invalid, or rounds to zero.

### `update_event`

Patches an event or the master event of a recurring series. Omitted fields are
preserved, `null` removes a nullable field, and `alarms: []` removes all alarms. An
optional `expected_etag` prevents overwriting a newer server version.

For travel time, omit `patch.travel_minutes` to keep the current value, set it to a
number to replace the duration, or set it to `null` to remove the duration and
related Apple routing metadata. For example, `"patch": { "travel_minutes": null }`
clears travel time. When converting an event with travel time to all-day, include
`travel_minutes: null` alongside the new start and end dates. Existing recurrence
exceptions retain their own travel settings.

### `delete_event`

Deletes an event or complete recurring series, optionally requiring an observed ETag.
Deleting a single expanded occurrence is not supported in the current release.

## Tech stack

- [Node.js 22+](https://nodejs.org/) (see [Node.js requirements](#nodejs-requirements))
- [TypeScript](https://www.typescriptlang.org/) with strict project rules
- [Model Context Protocol TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- [tsdav](https://github.com/natelindev/tsdav)
- [ical.js](https://github.com/kewisch/ical.js)
- [Zod](https://zod.dev/)
- [Vitest](https://vitest.dev/)
- [pnpm](https://pnpm.io/)
- [Docker](https://www.docker.com/)

## Installation

### Prerequisites

- An iCloud account with Calendar enabled.
- Two-factor authentication enabled for the Apple Account.
- An [app-specific password](https://support.apple.com/en-us/102654).
- Docker and Docker Compose for container deployment, Node.js 22+ for `npx`, or
  Claude Desktop for the one-click extension.
- pnpm is required only when building from source. Corepack and CI use the version
  pinned in `package.json`.

### Node.js requirements

| Use                                   | Node.js                                                            |
| ------------------------------------- | ------------------------------------------------------------------ |
| Claude Desktop extension (`.mcpb`)    | None to install; Claude Desktop uses its built-in Node.js          |
| `npx` or a global npm install         | 22 LTS or newer; CI tests 22 and 24                                |
| Docker image                          | None to install; the image ships Node.js 24                        |
| Building from source and contributing | 22.13 or newer, required by ESLint 10 and Vitest 5; 24 recommended |

`engines.node` in `package.json` is `>=22`. Node.js 20 reached end of life in April 2026
and is not supported; npm prints an `EBADENGINE` warning on older versions. Check the
version your MCP client will use with `node --version`. Desktop clients may use a
different `node` than your terminal, so if a client cannot start the server, point it at
the absolute path of a Node.js 22+ `npx` (`command -v npx` on macOS/Linux, `where npx`
on Windows).

### npm / npx

No global install or repository clone is required. MCP clients can launch the latest
published package directly:

```sh
CALDAV_USERNAME='user@example.com' \
CALDAV_PASSWORD='xxxx-xxxx-xxxx-xxxx' \
npx --yes @lukegskw/caldav-mcp@latest
```

The command waits for MCP messages on stdin and normally prints nothing to stdout. In
practice, add it to the client configuration as shown in [MCP client setup](#mcp-client-setup).
For reproducible environments, replace `latest` with an exact published version such as
`X.Y.Z`.

### Docker Compose

The recommended installation uses the published multi-architecture image:

```text
ghcr.io/lukegskw/caldav-mcp:latest
```

Download the Compose example:

```sh
curl -O https://raw.githubusercontent.com/lukegskw/caldav-mcp/main/compose.example.yaml
```

Provide the Apple Account email and app-specific password, then start the service:

```sh
export CALDAV_USERNAME='user@example.com'
export CALDAV_PASSWORD='xxxx-xxxx-xxxx-xxxx'
docker compose -f compose.example.yaml up -d
```

To publish a different host port, set:

```sh
export CALDAV_MCP_PUBLISHED_PORT=18100
docker compose -f compose.example.yaml up -d
```

The `latest` tag follows the newest stable release. Stable releases also publish an
exact tag such as `0.1.6` and a minor-series tag such as `0.1`. The Compose example
pins `latest` by digest so deployments are reproducible. To upgrade, download the
updated Compose example or replace the full image reference with the desired
published version and digest.

The Streamable HTTP endpoint will be available at:

```text
http://<host>:8100/mcp
```

The host port can change without changing port `8100` inside the container. No
persistent volume is required; calendar data remains in iCloud.

### Docker run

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

### Build the container from source

Building locally is optional. Prefer the published image unless you need to modify or
audit the container build.

```sh
git clone https://github.com/lukegskw/caldav-mcp.git
cd caldav-mcp
docker buildx build --load -t caldav-mcp:local .
```

### Local Node.js installation

Building from source requires Node.js 22.13 or newer; Node.js 24 is recommended.
Builds and typechecks use TypeScript 7. The `typescript` dependency aliases
`@typescript/typescript6` for ESLint, which still requires the TypeScript 6 API;
`@typescript/native` supplies TypeScript 7’s `tsc` executable. See the
[TypeScript migration guidance](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6.0).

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

## Configuration

All settings use the `CALDAV_` or `CALDAV_MCP_` prefix.

| Variable                        | Required    | Default                     | Description                                                                                 |
| ------------------------------- | ----------- | --------------------------- | ------------------------------------------------------------------------------------------- |
| `CALDAV_PROVIDER`               | No          | `icloud`                    | Provider policy: `icloud` (default) or `generic` (Radicale, Baikal, Nextcloud, Fastmail).   |
| `CALDAV_URL`                    | Conditional | `https://caldav.icloud.com` | CalDAV discovery URL. Optional for `icloud`; required when `CALDAV_PROVIDER=generic`.       |
| `CALDAV_USERNAME`               | Yes         | None                        | CalDAV username or Apple Account email.                                                     |
| `CALDAV_PASSWORD`               | Yes         | None                        | CalDAV password or Apple app-specific password (never your Apple Account password).         |
| `CALDAV_ALLOWED_CALENDAR_IDS`   | No          | Unrestricted                | One or more exact `calendar_id` values from `list_calendars`, comma-separated; never names. |
| `CALDAV_MCP_TRANSPORT`          | No          | `stdio`                     | `stdio` or `streamable-http`.                                                               |
| `CALDAV_MCP_HOST`               | No          | `0.0.0.0`                   | HTTP bind address.                                                                          |
| `CALDAV_MCP_PORT`               | No          | `8100`                      | HTTP listening port.                                                                        |
| `CALDAV_MCP_LOG_LEVEL`          | No          | `INFO`                      | Application log level.                                                                      |
| `CALDAV_MCP_REQUEST_TIMEOUT_MS` | No          | `30000`                     | CalDAV request timeout.                                                                     |

### Self-hosted and generic CalDAV servers (Radicale, Baikal, Nextcloud, Fastmail)

Set `CALDAV_PROVIDER=generic` and supply your server's CalDAV URL via `CALDAV_URL`.
In `generic` mode, Apple-specific alarm properties (`X-WR-ALARMUID`,
`X-APPLE-DEFAULT-ALARM`) are omitted while keeping full RFC 5545 `VALARM`, recurrence,
ETag concurrency, and `CALDAV_ALLOWED_CALENDAR_IDS` support.

```json
{
  "mcpServers": {
    "caldav": {
      "command": "npx",
      "args": ["--yes", "@lukegskw/caldav-mcp@latest"],
      "env": {
        "CALDAV_PROVIDER": "generic",
        "CALDAV_URL": "https://caldav.example.com/dav/",
        "CALDAV_USERNAME": "alice",
        "CALDAV_PASSWORD": "app-password"
      }
    }
  }
}
```

With Docker Compose (`compose.example.yaml`), export the same variables before starting
the container:

```sh
export CALDAV_PROVIDER='generic'
export CALDAV_URL='https://caldav.example.com/dav/'
export CALDAV_USERNAME='alice'
export CALDAV_PASSWORD='app-password'
docker compose -f compose.example.yaml up -d
```

Secrets must be supplied through the deployment platform or environment. Never commit
`.env`, pass credentials as MCP tool arguments, or include them in diagnostic reports.

### Restrict access to selected iCloud calendars (including shared calendars)

1. In a **trusted, temporary local MCP connection**, leave
   `CALDAV_ALLOWED_CALENDAR_IDS` unset and call `list_calendars`. Do not connect this
   unrestricted instance to an untrusted or less-trusted MCP client.
2. Copy the exact `calendar_id` of each desired collection. This opaque ID encodes
   the CalDAV collection URL, not its display name; renaming the calendar does
   not change the restriction. Shared calendars must already be accessible to
   the configured Apple Account, with write permission if writes are needed.
3. Stop the temporary instance. Set `CALDAV_ALLOWED_CALENDAR_IDS` and restart the
   server. Verify that `list_calendars` returns only the intended calendars before
   connecting other clients. Never automatically discover a replacement ID by
   calendar name.

Use the same variable for one calendar or a comma-separated allowlist:

```dotenv
# One calendar:
CALDAV_ALLOWED_CALENDAR_IDS=<calendar_id_1>
# Or multiple calendars (replace the line above):
CALDAV_ALLOWED_CALENDAR_IDS=<calendar_id_1>,<calendar_id_2>
```

Whitespace around IDs is ignored and duplicate IDs are deduplicated. Empty
entries (including a trailing comma) or any malformed or non-canonical ID reject
the entire configuration; they never disable the restriction.

For example, when deploying with Docker on an internal network shared only with
your MCP client:

```sh
# Add the following to a private .env file alongside your existing credentials:
# CALDAV_ALLOWED_CALENDAR_IDS=<exact calendar_id copied from list_calendars>

docker run --rm --name caldav-mcp \
  --network mcp-internal \
  --env-file .env \
  -e CALDAV_MCP_TRANSPORT=streamable-http \
  --read-only --cap-drop ALL --security-opt no-new-privileges:true \
  ghcr.io/lukegskw/caldav-mcp:latest
```

Ensure `.env` contains the actual `CALDAV_ALLOWED_CALENDAR_IDS`, not just the
commented example. Configure your MCP client on the same private Docker network
to use the Streamable HTTP endpoint `http://caldav-mcp:8100/mcp`. No host port
needs to be published. Do not give untrusted clients the Apple credentials, the
MCP container's environment/filesystem, or access to the Docker socket.

With the restriction set, all six tools are scoped to these collections, including
UID lookups, raw iCalendar reads, recurring-event handles, and writes. Forged or
previously obtained IDs for other calendars cannot grant access. Discovery is
rechecked before every event operation and immediately before update/delete;
if **any** allowed collection is missing, changed or ambiguous, or discovery fails,
**all** calendar access is blocked, including otherwise valid allowlist entries,
without using cached permissions or falling back to another calendar. Blank or
malformed values fail configuration validation. **Only an absent variable disables
the restriction** and preserves the original account-wide behavior.

This is an MCP application-level boundary, not an Apple-side credential scope:
the app-specific password still grants account-level CalDAV access. Anyone who
can change the server configuration or use those credentials directly can bypass
it. The HTTP endpoint has no built-in authentication; keep it on a trusted private
network (or behind an authenticated gateway), never on a public port.

## MCP client setup

### Claude Desktop extension (recommended)

Claude Desktop for macOS and Windows installs the server as a one-click
[MCP Bundle](https://github.com/modelcontextprotocol/mcpb) and runs it with its built-in
Node.js:

1. Download
   [`caldav-mcp.mcpb`](https://github.com/lukegskw/caldav-mcp/releases/latest/download/caldav-mcp.mcpb)
   from the latest release.
2. Open it with Claude Desktop (double-click it, or drag it onto
   **Settings -> Extensions**) and choose **Install**.
3. Enter the Apple Account email and app-specific password. The password is stored as
   a sensitive setting.

To upgrade, install the `.mcpb` from a newer release. See
[Claude Desktop extension](docs/claude-desktop-extension.md) for bundle contents and
how it is built and released.

### Gemini CLI extension

Install directly from GitHub and enable automatic extension updates:

```sh
gemini extensions install https://github.com/lukegskw/caldav-mcp --auto-update
```

Gemini prompts for the username and stores the app-specific password as a sensitive
setting. The public extension gallery discovers tagged releases from this repository.

### Manual configuration

For any MCP client that accepts Streamable HTTP server definitions, configure the URL:

```yaml
mcp_servers:
  caldav:
    url: http://<host>:8100/mcp
```

If the client shares the Compose network, use the service name and internal port:

```yaml
mcp_servers:
  caldav:
    url: http://caldav-mcp:8100/mcp
```

For clients that launch local `stdio` servers, prefer the npm command from
[Quick start](#quick-start). If a desktop client cannot find `npx`, use the absolute
path reported by `command -v npx` on macOS/Linux or `where npx` on Windows.

#### Claude Desktop

The [extension](#claude-desktop-extension-recommended) is the simplest option. To
configure the server manually instead, add the [Quick start](#quick-start) JSON under
`mcpServers` in `claude_desktop_config.json`, then completely restart Claude Desktop.
Open the file through **Settings -> Developer -> Edit Config** instead of assuming its
location.

#### Claude Code

Install directly as a Claude Code plugin (prompts securely for your Apple Account email
and app-specific password):

```text
/plugin marketplace add lukegskw/caldav-mcp
/plugin install caldav-mcp@caldav-mcp
```

Alternatively, [Claude Code](https://code.claude.com/docs/en/mcp) can add the same
`stdio` server at user scope:

```sh
claude mcp add --transport stdio --scope user \
  --env CALDAV_USERNAME=user@example.com \
  --env CALDAV_PASSWORD=xxxx-xxxx-xxxx-xxxx \
  icloud-calendar -- npx --yes @lukegskw/caldav-mcp@latest
```

This command places the values in Claude's MCP configuration. Avoid running it where
shell history is shared or retained insecurely.

#### VS Code

Click the **VS Code** button in [Quick start](#quick-start) to add the server with
interactive credential prompts, or add an entry to `.vscode/mcp.json` using `npx` and
VS Code `inputs` for `CALDAV_USERNAME` and `CALDAV_PASSWORD`.

#### Cursor

Click the **Cursor** button in [Quick start](#quick-start) and replace the placeholder
`CALDAV_USERNAME` and `CALDAV_PASSWORD` values in your Cursor MCP settings with your
Apple Account email and app-specific password.

#### Codex

Codex can add the server to its shared CLI and IDE configuration:

```sh
codex mcp add icloud-calendar \
  --env CALDAV_USERNAME=user@example.com \
  --env CALDAV_PASSWORD=xxxx-xxxx-xxxx-xxxx \
  -- npx --yes @lukegskw/caldav-mcp@latest
```

Run `codex mcp list` to verify it. For finer control, use the
[official Codex MCP configuration](https://developers.openai.com/codex/mcp/) in
`~/.codex/config.toml` or a project-scoped `.codex/config.toml`.

#### Gemini CLI

Following the [Gemini CLI MCP configuration](https://geminicli.com/docs/tools/mcp-server/),
add the server under `mcpServers` in `~/.gemini/settings.json` (user scope) or the
project's `.gemini/settings.json`:

```json
{
  "mcpServers": {
    "icloud-calendar": {
      "command": "npx",
      "args": ["--yes", "@lukegskw/caldav-mcp@latest"],
      "env": {
        "CALDAV_USERNAME": "user@example.com",
        "CALDAV_PASSWORD": "xxxx-xxxx-xxxx-xxxx"
      }
    }
  }
}
```

#### Claude Desktop (Docker, stdio alternative)

Claude Desktop launches local `stdio` servers as subprocesses. Running the published
container this way keeps the app-specific password on the client machine and opens no
network port, which matches the transport guidance in [Limitations](#limitations).

Add the server to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "icloud-calendar": {
      "command": "/absolute/path/to/docker",
      "args": [
        "run",
        "-i",
        "--rm",
        "--env-file",
        "/absolute/path/to/caldav-mcp.env",
        "-e",
        "CALDAV_PROVIDER=icloud",
        "-e",
        "CALDAV_MCP_TRANSPORT=stdio",
        "ghcr.io/lukegskw/caldav-mcp@sha256:<digest>"
      ]
    }
  }
}
```

`-i` is required. Without an attached stdin the client cannot speak MCP to the
container. `--rm` removes the container once the client stops it.

Supply credentials through `--env-file` rather than `-e`. Arguments passed to
`docker run` are visible in the host process list; the contents of an env file are not.
The file holds the variables described in [Configuration](#configuration):

```
CALDAV_USERNAME=user@example.com
CALDAV_PASSWORD=xxxx-xxxx-xxxx-xxxx
```

Pin the image by digest instead of `latest`, so that restarting the client cannot
silently start a different version:

```
docker pull ghcr.io/lukegskw/caldav-mcp:latest
docker images --digests ghcr.io/lukegskw/caldav-mcp
```

Restart Claude Desktop completely after editing the configuration file.

##### Windows

When Claude Desktop is installed from the Microsoft Store, Windows redirects
`%APPDATA%\Claude` into the package container and the file lives at:

```
%LOCALAPPDATA%\Packages\Claude_<package-id>\LocalCache\Roaming\Claude\claude_desktop_config.json
```

In that case `dir %APPDATA%\Claude` reports nothing. Server logs are written next to the
configuration file, in `logs\mcp-server-<server-name>.log`.

Use the absolute path to `docker.exe`, because `PATH` inside the package container is
not reliable. `where docker` prints it, typically
`C:\Program Files\Docker\Docker\resources\bin\docker.exe`. Backslashes must be escaped
in JSON.

Configuration formats differ between MCP clients. Consult the client's documentation
for its exact schema and reload or restart it after changing the server definition.

## Glama MCP directory

This server is listed on [Glama](https://glama.ai/mcp/servers/lukegskw/caldav-mcp),
where you can browse its six tools, inspect its security and quality score, and test
it online using [MCP Inspector](https://glama.ai/mcp/inspector):

<a href="https://glama.ai/mcp/servers/lukegskw/caldav-mcp">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/lukegskw/caldav-mcp/badge" alt="CalDAV MCP Server on Glama" />
</a>

## Verification

Check the container state and logs:

```sh
docker compose -f compose.example.yaml ps
docker compose -f compose.example.yaml logs caldav-mcp
```

The container should report `healthy`. The TCP healthcheck validates the server process,
not iCloud credentials.

Run the repository verification suite:

```sh
pnpm install --frozen-lockfile
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm test:integration
pnpm build
pnpm test:package
pnpm test:distribution
pnpm build:mcpb
pnpm test:mcpb
```

Finally, connect with an MCP client and confirm that all six tools are listed.

## Limitations

- One iCloud account is configured per server process or container.
- The Streamable HTTP endpoint has no authentication in the current release. Restrict it
  to a trusted LAN, VPN, or private container network; do not expose it directly to the
  internet.
- Individual recurrence occurrences are read-only. Updating or deleting the complete
  series is supported.
- Only `ACTION:DISPLAY` alarms are created.
- Individual iCalendar resources are limited to 5 MiB.
- Event list ranges are limited to 366 days and pages to 500 results.
- Events may contain at most 20 alarms.
- Attendee scheduling is outside the current scope.
- Only iCloud Calendar (manual validation) and Radicale (CI integration tests) are
  continuously verified; other RFC 4791 CalDAV servers are supported through
  `CALDAV_PROVIDER=generic` and community reports in
  [GitHub Discussions](https://github.com/lukegskw/caldav-mcp/discussions).

Review [SECURITY.md](SECURITY.md) before reporting a security
issue or attaching diagnostics.

## Contributing

Contributions are welcome. Before opening a pull request:

```sh
pnpm install --frozen-lockfile
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
docker buildx build --load -t caldav-mcp:test .
```

Changes to CalDAV writes or iCalendar serialization must preserve ETag checks, opaque
resource boundaries, unknown properties, recurrence exceptions, and alarms omitted from
patches. TypeScript changes must continue to satisfy the rules in
[`.codex/rules/typescript.md`](.codex/rules/typescript.md).

## Releasing

Releases are version-driven and automated from `main` so that a partial registry outage
can be retried without publishing a second npm version.

1. Prepare the new version with `pnpm release:prepare X.Y.Z`. This synchronizes the npm,
   MCP Registry, Gemini, Claude Plugin (`.claude-plugin/`), and MCP Bundle
   (`manifest.json`) metadata.
2. Run the verification suite, including `pnpm test:distribution` and `pnpm test:mcpb`.
3. Commit and push the release changes to `main`.
4. The release workflow validates the commit and creates the matching `vX.Y.Z` tag
   automatically before publishing.

The release workflow validates the versions, tests the packed npm artifact and the
Claude Desktop bundle, and publishes the exact, minor-series, and `latest` container
tags together with the npm package, MCP Registry entry, and GitHub release with
`caldav-mcp.mcpb` attached. Prereleases receive only their exact
container tag. Gemini can discover the tagged extension without another per-release
edit. A rerun skips matching artifacts that already exist and resumes the missing
steps. See [Claude Desktop extension](docs/claude-desktop-extension.md) for building,
testing, and shipping the `.mcpb` bundle.

## License

MIT. See [LICENSE](LICENSE).
