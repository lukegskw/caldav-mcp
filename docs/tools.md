# MCP Tools Reference

`@lukegskw/caldav-mcp` exposes six calendar tools over `stdio` or Streamable HTTP.

## `list_calendars`

Lists the calendars discovered for the configured account. Each result includes an
opaque `calendar_id`, display name, description, timezone, and best-effort write status.

## `list_events`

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

## `get_event`

Reads an event by `resource_id`, or by a `calendar_id` and UID pair. Raw iCalendar is
excluded by default and can be requested with `include_raw_ical: true` for controlled
diagnostics.

## `create_event`

Creates an event and reads back the representation stored by the server.

### Timed event with two alarms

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

### All-day event with an exclusive end date

```json
{
  "calendar_id": "opaque-calendar-id",
  "summary": "Trip",
  "start": { "date": "2026-09-06" },
  "end": { "date": "2026-09-08" },
  "alarms": []
}
```

### Recurring event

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

### Timed event with Apple Calendar travel time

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

## `update_event`

Patches an event or the master event of a recurring series. Omitted fields are
preserved, `null` removes a nullable field, and `alarms: []` removes all alarms. An
optional `expected_etag` prevents overwriting a newer server version.

Updates preserve the complete iCalendar resource, including unknown properties, Apple
extensions, `VTIMEZONE`, recurrence exceptions, and alarms omitted from a patch.

For travel time, omit `patch.travel_minutes` to keep the current value, set it to a
number to replace the duration, or set it to `null` to remove the duration and
related Apple routing metadata. For example, `"patch": { "travel_minutes": null }`
clears travel time. When converting an event with travel time to all-day, include
`travel_minutes: null` alongside the new start and end dates. Existing recurrence
exceptions retain their own travel settings.

## `delete_event`

Deletes an event or complete recurring series, optionally requiring an observed ETag.
Deleting a single expanded occurrence is not supported in the current release.
