# Contributing and Releasing

Contributions are welcome. Review [`SECURITY.md`](SECURITY.md) before reporting a
security issue or attaching diagnostics.

## Local verification suite

Before opening a pull request, run the repository verification suite:

```sh
pnpm install --frozen-lockfile
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:distribution
pnpm test:package
pnpm build:mcpb
pnpm test:mcpb
docker buildx build --load -t caldav-mcp:test .
```

To run the live Radicale integration suite locally, start Radicale with an
`Integration` calendar and set `RADICALE_URL` before running `pnpm test:integration`.

## Code invariants

- Changes to CalDAV writes or iCalendar serialization must preserve `ETag` checks,
  opaque `calendar_id` / `resource_id` boundaries, unknown properties, `VTIMEZONE`,
  recurrence exceptions, and alarms omitted from patches.
- When `CALDAV_ALLOWED_CALENDAR_IDS` is set, all discovery, read, and write paths must
  fail closed with `CALENDAR_ACCESS_DENIED`.
- TypeScript changes must satisfy the rules in
  [`.codex/rules/typescript.md`](.codex/rules/typescript.md).
- Never commit or include real credentials, Apple Account details, CalDAV URLs, or
  personal event data in code, tests, or diagnostics.

## Releasing

Releases are version-driven and automated from `main` so that a partial registry outage
can be retried without publishing a second npm version.

1. Prepare the new version with `pnpm release:prepare X.Y.Z`. This synchronizes the npm,
   MCP Registry (`server.json`), Gemini (`gemini-extension.json`), Claude Plugin
   (`.claude-plugin/`), and MCP Bundle (`manifest.json`) metadata.
2. Run the verification suite, including `pnpm test:distribution` and `pnpm test:mcpb`.
3. Commit and push the release changes to `main`.
4. The release workflow validates the commit, creates the matching `vX.Y.Z` tag, builds
   and tests the npm tarball and `.mcpb` bundle, and publishes:
   - Exact, minor-series, and `latest` multi-arch container tags to GHCR
   - The npm package with provenance
   - The MCP Registry entry
   - The GitHub Release with `caldav-mcp.mcpb` attached

Prereleases receive only their exact container tag. Rerunning a partially failed release
skips already-published artifacts and resumes missing steps. See
[Claude Desktop extension](docs/claude-desktop-extension.md) for `.mcpb` build details.
