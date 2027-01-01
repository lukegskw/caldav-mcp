# CalDAV MCP Server (iCloud & Self-Hosted CalDAV)

[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![CI](https://github.com/lukegskw/caldav-mcp/actions/workflows/container.yml/badge.svg)](https://github.com/lukegskw/caldav-mcp/actions/workflows/container.yml)
[![npm](https://img.shields.io/npm/v/@lukegskw/caldav-mcp?logo=npm)](https://www.npmjs.com/package/@lukegskw/caldav-mcp)
[![npm downloads](https://img.shields.io/npm/dm/@lukegskw/caldav-mcp?logo=npm)](https://www.npmjs.com/package/@lukegskw/caldav-mcp)
[![Container](https://img.shields.io/badge/GHCR-amd64%20%7C%20arm64-2496ED?logo=docker&logoColor=white)](https://github.com/lukegskw/caldav-mcp/pkgs/container/caldav-mcp)
[![MCP Registry](https://img.shields.io/badge/MCP_Registry-listed-5A67D8)](https://registry.modelcontextprotocol.io/?q=io.github.lukegskw%2Fcaldav-mcp)
[![Glama MCP Server](https://glama.ai/mcp/servers/lukegskw/caldav-mcp/badges/score.svg)](https://glama.ai/mcp/servers/lukegskw/caldav-mcp)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](https://github.com/lukegskw/caldav-mcp/blob/main/LICENSE)

Cross-platform (Linux, Docker, macOS, Windows) Model Context Protocol server for
**Apple iCloud Calendar** and **RFC 4791 CalDAV** servers (**Radicale**, **Baikal**,
**Nextcloud**, **Fastmail**, etc.) — built for lossless RFC 5545 patching, ETag
concurrency protection, native multi-`VALARM` reminders, and Apple Calendar travel time.

> Independent open-source project, not affiliated with or endorsed by Apple Inc.

![CalDAV MCP Server overview](https://raw.githubusercontent.com/lukegskw/caldav-mcp/main/docs/assets/social-preview.png)

## Quick start

For iCloud Calendar, create an
[Apple app-specific password](https://support.apple.com/en-us/102654) first.

[![Install in Claude Desktop](https://img.shields.io/badge/Claude_Desktop-Download_.mcpb-D97757?style=for-the-badge&logo=claude&logoColor=white)](https://github.com/lukegskw/caldav-mcp/releases/latest/download/caldav-mcp.mcpb)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-Install_MCP-0098FF?style=for-the-badge&logo=visualstudiocode&logoColor=white)](https://vscode.dev/redirect/mcp/install?name=icloud-calendar&inputs=%5B%7B%22id%22%3A%22caldav_username%22%2C%22type%22%3A%22promptString%22%2C%22description%22%3A%22Apple%20Account%20email%22%7D%2C%7B%22id%22%3A%22caldav_password%22%2C%22type%22%3A%22promptString%22%2C%22description%22%3A%22Apple%20app-specific%20password%22%2C%22password%22%3Atrue%7D%5D&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22--yes%22%2C%22%40lukegskw%2Fcaldav-mcp%40latest%22%5D%2C%22env%22%3A%7B%22CALDAV_USERNAME%22%3A%22%24%7Binput%3Acaldav_username%7D%22%2C%22CALDAV_PASSWORD%22%3A%22%24%7Binput%3Acaldav_password%7D%22%7D%7D)
[![Install in Cursor](https://img.shields.io/badge/Cursor-Install_MCP-111111?style=for-the-badge&logo=cursor&logoColor=white)](https://cursor.com/install-mcp?name=icloud-calendar&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyItLXllcyIsIkBsdWtlZ3Nrdy9jYWxkYXYtbWNwQGxhdGVzdCJdLCJlbnYiOnsiQ0FMREFWX1VTRVJOQU1FIjoidXNlckBleGFtcGxlLmNvbSIsIkNBTERBVl9QQVNTV09SRCI6Inh4eHgteHh4eC14eHh4LXh4eHgifX0%3D)

- **Claude Desktop (zero-install `.mcpb`):** download
  [`caldav-mcp.mcpb`](https://github.com/lukegskw/caldav-mcp/releases/latest/download/caldav-mcp.mcpb),
  open it in Claude Desktop, and enter your credentials.
- **Claude Code plugin:** `/plugin marketplace add lukegskw/caldav-mcp` then
  `/plugin install caldav-mcp@caldav-mcp`.
- **Gemini CLI extension:**
  `gemini extensions install https://github.com/lukegskw/caldav-mcp --auto-update`.
- **Any `stdio` MCP client (Node.js 22+):**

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

- **Docker Compose (Streamable HTTP on `http://<host>:8100/mcp`):**

```sh
curl -O https://raw.githubusercontent.com/lukegskw/caldav-mcp/main/compose.example.yaml
export CALDAV_USERNAME='user@example.com' CALDAV_PASSWORD='xxxx-xxxx-xxxx-xxxx'
docker compose -f compose.example.yaml up -d
```

See [MCP client setup](https://github.com/lukegskw/caldav-mcp/blob/main/docs/clients.md)
(Codex, manual JSON, Docker `stdio`, Windows Store) and
[Deployment guide](https://github.com/lukegskw/caldav-mcp/blob/main/docs/deployment.md)
(Docker run, Node.js versions, building from source).

## Why this server?

Naive CalDAV wrappers regenerate `.ics` payloads from scratch, silently stripping
Apple metadata, time zones, extra reminders, or edits made on other devices. This
server enforces strict RFC 5545 and security invariants:

| Concern                     | How `@lukegskw/caldav-mcp` handles it                                                                                                                       |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Lossless edits**          | Patches the existing iCalendar resource in place — preserving unknown properties, Apple extensions, `VTIMEZONE`, recurrence exceptions, and omitted alarms. |
| **Concurrent edits**        | Enforces optimistic concurrency with `ETag` checks and opaque resource IDs instead of assuming filenames equal event UIDs.                                  |
| **Agent blast radius**      | Fail-closed calendar allowlist (`CALDAV_ALLOWED_CALENDAR_IDS`) scopes all six tools to exact opaque calendar IDs, including shared calendars.               |
| **Apple Calendar fidelity** | Native multi-`VALARM` reminders with Apple extensions and travel time (`X-APPLE-TRAVEL-DURATION`), without requiring macOS or AppleScript.                  |
| **Hardened runtime**        | Runs in memory with no database, no telemetry, redacted logs/errors, and a non-root `--read-only` multi-arch container (`amd64` / `arm64`).                 |

## Provider compatibility

| Provider                                                           | `CALDAV_PROVIDER`    | Status                        | Notes                                                                                                                   |
| ------------------------------------------------------------------ | -------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| **Apple iCloud Calendar**                                          | `icloud` _(default)_ | Official (manually validated) | Uses `https://caldav.icloud.com`, emits Apple alarm extensions and `X-APPLE-TRAVEL-DURATION`.                           |
| **Radicale**                                                       | `generic`            | Official (CI-validated)       | Integration-tested on every commit and release (`CRUD`, `ETag` conflicts, `RRULE`, all-day, multi-`VALARM`, allowlist). |
| **Nextcloud, Baikal, Fastmail, Synology & other RFC 4791 servers** | `generic`            | Supported via standard CalDAV | Set `CALDAV_PROVIDER=generic` and `CALDAV_URL`. Omits Apple-only alarm extensions.                                      |

Using another CalDAV server? Share your setup in the
[Provider Compatibility Matrix discussion](https://github.com/lukegskw/caldav-mcp/discussions/93).

For **self-hosted / generic CalDAV**, add `CALDAV_PROVIDER` and `CALDAV_URL`:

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

## MCP tools

| Tool             | Description                                                                                                           |
| ---------------- | --------------------------------------------------------------------------------------------------------------------- |
| `list_calendars` | Lists discovered calendars with opaque `calendar_id`, display name, timezone, and write status.                       |
| `list_events`    | Lists events in a semi-open time range (up to 366 days, paginated up to 500) and expands recurrences.                 |
| `get_event`      | Reads one event by `resource_id` or `(calendar_id, uid)`; optional `include_raw_ical: true`.                          |
| `create_event`   | Creates timed, all-day, or recurring (`RRULE`) events with up to 20 `VALARM` reminders and optional `travel_minutes`. |
| `update_event`   | Patches an event or recurring series in place with optional `expected_etag`; omitted fields and alarms are preserved. |
| `delete_event`   | Deletes an event or complete recurring series with optional `expected_etag`.                                          |

Full schemas and JSON examples: [MCP tools reference](https://github.com/lukegskw/caldav-mcp/blob/main/docs/tools.md).

## Configuration

| Variable                        | Required    | Default                     | Description                                                                             |
| ------------------------------- | ----------- | --------------------------- | --------------------------------------------------------------------------------------- |
| `CALDAV_PROVIDER`               | No          | `icloud`                    | `icloud` (default) or `generic` (Radicale, Baikal, Nextcloud, Fastmail).                |
| `CALDAV_URL`                    | Conditional | `https://caldav.icloud.com` | CalDAV URL; required when `CALDAV_PROVIDER=generic`.                                    |
| `CALDAV_USERNAME`               | Yes         | None                        | CalDAV username or Apple Account email.                                                 |
| `CALDAV_PASSWORD`               | Yes         | None                        | CalDAV password or Apple app-specific password.                                         |
| `CALDAV_ALLOWED_CALENDAR_IDS`   | No          | Unrestricted                | Comma-separated exact `calendar_id` values from `list_calendars` (never display names). |
| `CALDAV_MCP_TRANSPORT`          | No          | `stdio`                     | `stdio` or `streamable-http`.                                                           |
| `CALDAV_MCP_HOST`               | No          | `0.0.0.0`                   | HTTP bind address.                                                                      |
| `CALDAV_MCP_PORT`               | No          | `8100`                      | HTTP listening port.                                                                    |
| `CALDAV_MCP_LOG_LEVEL`          | No          | `INFO`                      | `DEBUG`, `INFO`, `WARNING`, or `ERROR`.                                                 |
| `CALDAV_MCP_REQUEST_TIMEOUT_MS` | No          | `30000`                     | CalDAV request timeout in milliseconds.                                                 |

To restrict an AI client to one or more specific (or shared) calendars with fail-closed
enforcement, see the
[Calendar allowlist security guide](https://github.com/lukegskw/caldav-mcp/blob/main/docs/calendar-allowlist.md).

## Glama MCP directory

Listed on [Glama](https://glama.ai/mcp/servers/lukegskw/caldav-mcp), where you can
inspect the six tools, check the security/quality score, and test online with
[MCP Inspector](https://glama.ai/mcp/inspector):

<a href="https://glama.ai/mcp/servers/lukegskw/caldav-mcp">
  <img width="380" height="200" src="https://glama.ai/mcp/servers/lukegskw/caldav-mcp/badge" alt="CalDAV MCP Server on Glama" />
</a>

## Limitations

- One CalDAV account per server process or container.
- The Streamable HTTP endpoint has no built-in authentication — keep it on a trusted
  LAN, VPN, or private container network.
- Individual recurrence occurrences are read-only; updates and deletes apply to the
  complete series.
- Only `ACTION:DISPLAY` alarms are created (max 20 per event; max 5 MiB per `.ics`).
- Attendee scheduling is outside the current scope.

## Documentation & License

- [MCP tools reference](https://github.com/lukegskw/caldav-mcp/blob/main/docs/tools.md)
- [MCP client setup](https://github.com/lukegskw/caldav-mcp/blob/main/docs/clients.md) &
  [Claude Desktop extension](https://github.com/lukegskw/caldav-mcp/blob/main/docs/claude-desktop-extension.md)
- [Deployment & Docker guide](https://github.com/lukegskw/caldav-mcp/blob/main/docs/deployment.md)
- [Calendar allowlist security guide](https://github.com/lukegskw/caldav-mcp/blob/main/docs/calendar-allowlist.md)
- [Contributing & releasing](https://github.com/lukegskw/caldav-mcp/blob/main/CONTRIBUTING.md) ·
  [Security policy](https://github.com/lukegskw/caldav-mcp/blob/main/SECURITY.md) ·
  [Privacy policy](https://github.com/lukegskw/caldav-mcp/blob/main/PRIVACY.md)

MIT — see [LICENSE](https://github.com/lukegskw/caldav-mcp/blob/main/LICENSE).
