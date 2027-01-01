# MCP Client Setup

## Claude Desktop extension (recommended)

Claude Desktop for macOS and Windows installs the server as a one-click
[MCP Bundle](https://github.com/modelcontextprotocol/mcpb) and runs it with its built-in
Node.js:

1. Download
   [`caldav-mcp.mcpb`](https://github.com/lukegskw/caldav-mcp/releases/latest/download/caldav-mcp.mcpb)
   from the latest release.
2. Open it with Claude Desktop (double-click it, or drag it onto
   **Settings -> Extensions**) and choose **Install**.
3. Enter your Apple Account email and app-specific password. The password is stored as
   a sensitive setting.

To upgrade, install the `.mcpb` from a newer release. See
[Claude Desktop extension](claude-desktop-extension.md) for bundle details.

## Claude Code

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

Avoid running commands containing secrets where shell history is shared or retained
insecurely.

## Gemini CLI extension

Install directly from GitHub and enable automatic extension updates:

```sh
gemini extensions install https://github.com/lukegskw/caldav-mcp --auto-update
```

Gemini prompts for the username and stores the app-specific password as a sensitive
setting. Alternatively, add the `stdio` JSON entry under `mcpServers` in
`~/.gemini/settings.json` (user scope) or `.gemini/settings.json` (project scope).

## VS Code

Use the one-click **VS Code** button in the [README](../README.md#quick-start) to add
the server with interactive credential prompts, or add an entry to `.vscode/mcp.json`
using `npx` and VS Code `inputs` for `CALDAV_USERNAME` and `CALDAV_PASSWORD`.

## Cursor

Use the one-click **Cursor** button in the [README](../README.md#quick-start) and
replace the placeholder `CALDAV_USERNAME` and `CALDAV_PASSWORD` values in your Cursor
MCP settings with your credentials.

## Codex

Add the server to your shared CLI and IDE configuration:

```sh
codex mcp add icloud-calendar \
  --env CALDAV_USERNAME=user@example.com \
  --env CALDAV_PASSWORD=xxxx-xxxx-xxxx-xxxx \
  -- npx --yes @lukegskw/caldav-mcp@latest
```

Run `codex mcp list` to verify it. For finer control, edit `~/.codex/config.toml` or a
project-scoped `.codex/config.toml` following the
[official Codex MCP configuration](https://developers.openai.com/codex/mcp/).

## Streamable HTTP clients

For any MCP client that accepts Streamable HTTP server definitions, configure the URL:

```yaml
mcp_servers:
  caldav:
    url: http://<host>:8100/mcp
```

If the client shares the Docker Compose network, use the service name and internal port:

```yaml
mcp_servers:
  caldav:
    url: http://caldav-mcp:8100/mcp
```

## Claude Desktop manual JSON configuration

To configure Claude Desktop manually instead of using `.mcpb`, open
`claude_desktop_config.json` via **Settings -> Developer -> Edit Config** and add the
`npx` `stdio` configuration under `mcpServers`, then completely restart Claude Desktop.
If a desktop client cannot find `npx`, use the absolute path reported by
`command -v npx` on macOS/Linux or `where npx` on Windows.

## Claude Desktop (Docker, `stdio` alternative)

Running the published container over `stdio` keeps credentials on the client machine and
opens no network port. Add this entry to `claude_desktop_config.json`:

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

- `-i` is required so the client can speak MCP over stdin.
- `--rm` removes the container once the client stops it.
- Supply credentials via `--env-file` rather than `-e` so they are not visible in the
  host process list:

```dotenv
CALDAV_USERNAME=user@example.com
CALDAV_PASSWORD=xxxx-xxxx-xxxx-xxxx
```

Pin the image by digest instead of `latest` so restarts cannot silently pull a different
version:

```sh
docker pull ghcr.io/lukegskw/caldav-mcp:latest
docker images --digests ghcr.io/lukegskw/caldav-mcp
```

Restart Claude Desktop completely after editing the configuration file.

### Windows (Microsoft Store Claude Desktop)

When Claude Desktop is installed from the Microsoft Store, Windows redirects
`%APPDATA%\Claude` into the package container and the file lives at:

```text
%LOCALAPPDATA%\Packages\Claude_<package-id>\LocalCache\Roaming\Claude\claude_desktop_config.json
```

Server logs are written next to the configuration file in
`logs\mcp-server-<server-name>.log`. Use the absolute path to `docker.exe` (`where docker`,
typically `C:\Program Files\Docker\Docker\resources\bin\docker.exe`) with escaped
backslashes in JSON.
