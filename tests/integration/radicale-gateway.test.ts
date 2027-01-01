import { describe, expect, it } from "vitest";

import {
  createCalDavGateway,
  createCalendarId,
  createCalendarService,
  createEventInputSchema,
  eventPatchSchema,
  genericProviderPolicy,
  loadConfig,
} from "../../src/index.js";

const radicaleEnabled = process.env["RADICALE_URL"] !== undefined;
const radicaleUrl = process.env["RADICALE_URL"] ?? "http://127.0.0.1:5232";
const config = loadConfig({
  CALDAV_PROVIDER: "generic",
  CALDAV_URL: radicaleUrl,
  CALDAV_USERNAME: "test",
  CALDAV_PASSWORD: "test",
  CALDAV_MCP_REQUEST_TIMEOUT_MS: "5000",
});

const findIntegrationCalendar = async (
  service: ReturnType<typeof createCalendarService>,
) => {
  const calendars = await service.listCalendars();
  const calendar = calendars.find(
    (candidate) => candidate.displayName === "Integration",
  );
  expect(calendar).toBeDefined();
  if (calendar === undefined) {
    throw new Error("Missing Radicale integration calendar");
  }
  return calendar;
};

describe.skipIf(!radicaleEnabled)("Radicale gateway contract", () => {
  it("discovers a calendar, performs conditional CRUD, and omits Apple-only alarm extensions", async () => {
    const service = createCalendarService(
      createCalDavGateway(config),
      genericProviderPolicy,
    );
    const calendar = await findIntegrationCalendar(service);

    const created = await service.createEvent(
      createEventInputSchema.parse({
        calendar_id: calendar.calendarId,
        summary: "Radicale contract event",
        start: {
          date_time: "2026-09-06T03:00:00+02:00",
          timezone: "Europe/Berlin",
        },
        end: {
          date_time: "2026-09-06T03:30:00+02:00",
          timezone: "Europe/Berlin",
        },
        alarms: [{ minutes_before: 60 }, { minutes_before: 0 }],
        travel_minutes: 30,
      }),
    );

    try {
      expect(created.etag).not.toBeNull();
      expect(created.alarms).toHaveLength(2);
      expect(created.travelMinutes).toBe(30);

      const withRaw = await service.getEvent(created.resourceId, true);
      expect(withRaw.rawIcal).toContain("BEGIN:VALARM");
      expect(withRaw.rawIcal).not.toContain("X-WR-ALARMUID");
      expect(withRaw.rawIcal).not.toContain("X-APPLE-DEFAULT-ALARM");

      const listed = await service.listEvents(
        calendar.calendarId,
        "2026-09-01T00:00:00Z",
        "2026-10-01T00:00:00Z",
      );
      expect(listed.map((event) => event.uid)).toContain(created.uid);
      expect(
        listed.find((event) => event.uid === created.uid)?.travelMinutes,
      ).toBe(30);

      const updated = await service.updateEvent({
        resourceId: created.resourceId,
        ...(created.etag === null ? {} : { expectedEtag: created.etag }),
        patch: eventPatchSchema.parse({
          summary: "Updated through tsdav",
          travel_minutes: 45,
        }),
      });
      expect(updated.summary).toBe("Updated through tsdav");
      expect(updated.alarms).toHaveLength(2);
      expect(updated.travelMinutes).toBe(45);

      if (created.etag !== null && created.etag !== updated.etag) {
        await expect(
          service.updateEvent({
            resourceId: updated.resourceId,
            expectedEtag: created.etag,
            patch: eventPatchSchema.parse({
              summary: "Stale write must fail",
            }),
          }),
        ).rejects.toMatchObject({ code: "ETAG_CONFLICT" });
      }

      await service.deleteEvent({
        resourceId: updated.resourceId,
        ...(updated.etag === null ? {} : { expectedEtag: updated.etag }),
      });
      await expect(service.getEvent(updated.resourceId)).rejects.toMatchObject({
        code: "EVENT_NOT_FOUND",
      });
    } catch (cause) {
      await service
        .deleteEvent({ resourceId: created.resourceId })
        .catch(() => undefined);
      throw cause;
    }
  });

  it("supports recurring series expansion and all-day events on generic CalDAV", async () => {
    const service = createCalendarService(
      createCalDavGateway(config),
      genericProviderPolicy,
    );
    const calendar = await findIntegrationCalendar(service);

    const recurring = await service.createEvent(
      createEventInputSchema.parse({
        calendar_id: calendar.calendarId,
        summary: "Weekly sync",
        start: {
          date_time: "2026-10-05T09:00:00+02:00",
          timezone: "Europe/Berlin",
        },
        end: {
          date_time: "2026-10-05T09:30:00+02:00",
          timezone: "Europe/Berlin",
        },
        rrule: "FREQ=WEEKLY;COUNT=3",
      }),
    );
    const allDay = await service.createEvent(
      createEventInputSchema.parse({
        calendar_id: calendar.calendarId,
        summary: "Offsite",
        start: { date: "2026-10-10" },
        end: { date: "2026-10-12" },
        alarms: [],
      }),
    );

    try {
      const listed = await service.listEvents(
        calendar.calendarId,
        "2026-10-01T00:00:00Z",
        "2026-11-01T00:00:00Z",
      );
      const occurrences = listed.filter((event) => event.uid === recurring.uid);
      expect(occurrences).toHaveLength(3);

      const listedAllDay = listed.find((event) => event.uid === allDay.uid);
      expect(listedAllDay?.start).toEqual({ date: "2026-10-10" });
      expect(listedAllDay?.end).toEqual({ date: "2026-10-12" });
    } finally {
      await service
        .deleteEvent({ resourceId: recurring.resourceId })
        .catch(() => undefined);
      await service
        .deleteEvent({ resourceId: allDay.resourceId })
        .catch(() => undefined);
    }
  });

  it("enforces fail-closed calendar allowlists against Radicale", async () => {
    const unrestrictedService = createCalendarService(
      createCalDavGateway(config),
      genericProviderPolicy,
    );
    const calendar = await findIntegrationCalendar(unrestrictedService);

    const restrictedConfig = loadConfig({
      CALDAV_PROVIDER: "generic",
      CALDAV_URL: radicaleUrl,
      CALDAV_USERNAME: "test",
      CALDAV_PASSWORD: "test",
      CALDAV_ALLOWED_CALENDAR_IDS: calendar.calendarId,
      CALDAV_MCP_REQUEST_TIMEOUT_MS: "5000",
    });
    const restrictedService = createCalendarService(
      createCalDavGateway(restrictedConfig),
      genericProviderPolicy,
    );

    const allowedCalendars = await restrictedService.listCalendars();
    expect(allowedCalendars.map((entry) => entry.calendarId)).toEqual([
      calendar.calendarId,
    ]);

    const disallowedId = createCalendarId(
      `${radicaleUrl}/test/other-calendar/`,
    );
    await expect(
      restrictedService.listEvents(
        disallowedId,
        "2026-09-01T00:00:00Z",
        "2026-10-01T00:00:00Z",
      ),
    ).rejects.toMatchObject({ code: "CALENDAR_ACCESS_DENIED" });
  });
});
