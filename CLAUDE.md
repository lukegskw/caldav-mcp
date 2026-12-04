# Project Instructions

This repository is `@lukegskw/caldav-mcp`, a TypeScript MCP server for iCloud Calendar (CalDAV) with native multi-VALARM support.

## Required Rules & Skills

Always follow the project's TypeScript rules as the source of truth:

@.codex/rules/typescript.md

Additional project skills and guidelines:

- Code reviews: [`.codex/skills/code-review/SKILL.md`](.codex/skills/code-review/SKILL.md)
- Feature / architecture brainstorming: [`.codex/skills/brainstorming/SKILL.md`](.codex/skills/brainstorming/SKILL.md)
- Security & privacy boundaries: [`SECURITY.md`](SECURITY.md)

## Project Invariants

- **Module boundaries & imports:** Follow the barrel-export pattern — import cross-folder symbols from the module's `index.js` barrel (e.g., `./caldav/index.js`), never from nested internal files.
- **CalDAV & iCalendar safety:** Preserve ETag concurrency checks, opaque `calendar_id` / `resource_id` boundaries, unknown iCalendar properties, recurrence exceptions, and alarms omitted from patches.
- **Calendar access restriction:** When `CALDAV_ALLOWED_CALENDAR_IDS` is set, all discovery, read, and write paths must fail closed with `CALENDAR_ACCESS_DENIED` rather than falling back to cached or other collections.
- **Secrets & privacy:** Never read, log, commit, or include credentials (`.env`), Apple Account details, CalDAV URLs, or personal event data in code, tests, or diagnostics. Use synthetic calendar data in tests.
- **Code quality:** Prioritize readability, simplicity (KISS), DRY, and SOLID principles. Write code comments in English explaining _why_, not just _what_.

## Verification Before Finishing

Run the full verification suite before completing any code change:

```sh
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```
