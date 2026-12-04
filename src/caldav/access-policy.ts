import type { DAVCalendar } from "tsdav";

import { createAppError, type AppError } from "../errors.js";
import { createCalendarId, readCalendarId } from "./resource-handle.js";

// Reject double-encoded path/URL metacharacters (null, #, %, ., /, ?, \) so
// intermediary decoding cannot escape the collection, while still permitting
// legitimate existing filenames that include a literal percent sign.
const doubleEncodedSpecialPattern = /%(?:00|23|25|2e|2f|3f|5c)/i;

export const ensureTrailingSlash = (value: string): string =>
  value.endsWith("/") ? value : `${value}/`;

export const calendarUrlsEqual = (left: string, right: string): boolean => {
  const withoutTrailingSlash = (value: string): string =>
    value.endsWith("/") ? value.slice(0, -1) : value;
  return withoutTrailingSlash(left) === withoutTrailingSlash(right);
};

export const createAccessDeniedError = (): AppError =>
  createAppError({
    code: "CALENDAR_ACCESS_DENIED",
    message:
      "Calendar access is restricted and the target cannot be authorized",
  });

const parseUrlOrDeny = (value: string): URL => {
  try {
    return new URL(value);
  } catch {
    throw createAccessDeniedError();
  }
};

const decodeSegmentOrDeny = (segment: string): string => {
  try {
    return decodeURIComponent(segment);
  } catch {
    throw createAccessDeniedError();
  }
};

// IDs identify collection URLs, never display names. Validate the entire
// allowlist before granting access so a missing or ambiguous entry cannot
// silently degrade into a partially applied policy.
export const resolveAllowedCalendars = (
  calendars: readonly DAVCalendar[],
  allowedCalendarIds: readonly string[] | undefined,
): readonly DAVCalendar[] => {
  if (allowedCalendarIds === undefined || allowedCalendarIds.length === 0) {
    throw createAccessDeniedError();
  }
  return allowedCalendarIds.map((id) => {
    let calendarUrl: string;
    try {
      ({ calendarUrl } = readCalendarId(id));
    } catch {
      throw createAccessDeniedError();
    }
    const matches = calendars.filter((calendar) =>
      calendarUrlsEqual(calendar.url, calendarUrl),
    );
    const calendar = matches[0];
    if (
      matches.length !== 1 ||
      calendar === undefined ||
      createCalendarId(calendar.url) !== id
    ) {
      throw createAccessDeniedError();
    }
    return calendar;
  });
};

export const assertCreateFilename = (filename: string): void => {
  if (filename === "") {
    throw createAccessDeniedError();
  }
  const decoded = decodeSegmentOrDeny(filename);
  if (
    decoded === "" ||
    decoded === "." ||
    decoded === ".." ||
    decoded.includes("\0") ||
    /[\\/?#]/.test(decoded) ||
    doubleEncodedSpecialPattern.test(decoded)
  ) {
    throw createAccessDeniedError();
  }
};

// Only canonical, immediate collection members are usable. Encoded separators
// and nested or double-encoded traversal must not reach CalDAV.
export const assertResourceUrl = (
  calendar: DAVCalendar,
  resourceUrl: string,
): void => {
  const collection = parseUrlOrDeny(calendar.url);
  const resource = parseUrlOrDeny(resourceUrl);
  const collectionPath = ensureTrailingSlash(collection.pathname);
  if (
    resource.href !== resourceUrl ||
    resource.origin !== collection.origin ||
    resource.username !== "" ||
    resource.password !== "" ||
    resource.search !== "" ||
    resource.hash !== "" ||
    !resource.pathname.startsWith(collectionPath)
  ) {
    throw createAccessDeniedError();
  }
  const filename = resource.pathname.slice(collectionPath.length);
  const decoded = decodeSegmentOrDeny(filename);
  if (
    decoded === "" ||
    decoded === "." ||
    decoded === ".." ||
    decoded.includes("\0") ||
    /[\\/]/.test(decoded) ||
    doubleEncodedSpecialPattern.test(decoded)
  ) {
    throw createAccessDeniedError();
  }
};
