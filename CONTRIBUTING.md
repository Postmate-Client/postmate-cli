# Contributing

Bug reports, ideas and pull requests are welcome.

## Set up

Needs Node.js 20 or later.

```bash
git clone https://github.com/postmate-client/postmate-cli.git
cd postmate-cli
npm ci
npm run build
node dist/index.js --help
```

To try a change, run `node <path-to-repo>/dist/index.js run <collection> <env>` in a project that has a `.postmate` folder.

## Where things live

| Path | What it does |
| ---- | ------------ |
| `src/index.ts` | The `pmc run` command, console output and reports |
| `src/mcpCommand.ts` | The `pmc mcp` command |
| `src/utils/` | Project lookup, secrets, connection flags and logging |

Sending requests, scripting, assertions and report contents live in `@postmate/core`, which is not open source. If your bug is there, open an issue here and it will be fixed in core.

## Pull requests

- For anything bigger than a small fix, open an issue first.
- Keep each pull request to one change, and make sure `npm run build` passes.
- In `pmc mcp`, stdout carries the MCP protocol. Write logs to stderr only.
- Pass or fail comes from assertions, never from the HTTP status code.

## Security

Please do not report security problems in a public issue. Use **Report a vulnerability** on the repository's Security tab.

Never include real tokens, passwords or internal URLs in an issue. Output from `PMC_DEBUG=1` can contain auth headers, so check it before you paste it.
