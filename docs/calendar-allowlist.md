# Restricting Access to Selected Calendars (`CALDAV_ALLOWED_CALENDAR_IDS`)

`CALDAV_ALLOWED_CALENDAR_IDS` restricts all six MCP tools to one or more exact opaque
`calendar_id` values (including shared calendars), failing closed on any mismatch or
discovery failure.

## Setup steps

1. In a **trusted, temporary local MCP connection**, leave
   `CALDAV_ALLOWED_CALENDAR_IDS` unset and call `list_calendars`. Do not connect this
   unrestricted instance to an untrusted or less-trusted MCP client.
2. Copy the exact `calendar_id` of each desired collection. This opaque ID encodes
   the CalDAV collection URL, not its display name; renaming the calendar does not
   change the restriction. Shared calendars must already be accessible to the
   configured account, with write permission if writes are needed.
3. Stop the temporary instance. Set `CALDAV_ALLOWED_CALENDAR_IDS` and restart the
   server. Verify that `list_calendars` returns only the intended calendars before
   connecting other clients. Never automatically discover a replacement ID by calendar
   name.

Use the same variable for one calendar or a comma-separated allowlist:

```dotenv
# One calendar:
CALDAV_ALLOWED_CALENDAR_IDS=<calendar_id_1>
# Or multiple calendars (replace the line above):
CALDAV_ALLOWED_CALENDAR_IDS=<calendar_id_1>,<calendar_id_2>
```

Whitespace around IDs is ignored and duplicate IDs are deduplicated. Empty entries
(including a trailing comma) or any malformed or non-canonical ID reject the entire
configuration; they never disable the restriction.

## Docker example (private internal network)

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

Configure your MCP client on the same private Docker network to use
`http://caldav-mcp:8100/mcp` without publishing a host port. Do not give untrusted
clients the CalDAV credentials, the container's environment/filesystem, or access to
the Docker socket.

## Fail-closed guarantees and trust boundary

- All six tools are scoped to the allowlisted collections, including UID lookups, raw
  iCalendar reads, recurring-event handles, and writes.
- Forged or previously obtained IDs for other calendars are rejected with
  `CALENDAR_ACCESS_DENIED`.
- Discovery is rechecked before every event operation and immediately before
  update/delete; if **any** allowed collection is missing, changed, or ambiguous, or
  discovery fails, **all** calendar access is blocked without falling back to cached
  permissions or another calendar.
- **Only an absent variable disables the restriction** and restores account-wide
  behavior.
- This is an MCP application-level boundary, not a server-side credential scope: the
  configured CalDAV password still grants account-level access. Anyone who can modify
  server configuration or use those credentials directly can bypass it. The HTTP
  endpoint has no built-in authentication; keep it on a trusted private network or
  behind an authenticated gateway.
