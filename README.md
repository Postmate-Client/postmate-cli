# Postmate CLI

Run your [Postmate Client](https://www.postmateclient.com/) API collections from the terminal and in CI, and let AI agents send your saved requests over MCP. No account, no cloud sync, no telemetry.

## Install

Needs Node.js 20 or later.

```bash
npm install -g @postmate/cli
pmc --version
```

## Quick start

`pmc` works in any project that has a `.postmate` folder, which the VS Code extension creates when you turn on `Use Workspace As Project Dir`. Run it from the project root or any folder below it.

```bash
pmc run --collection school --env Dev

# one run per row of a data table
pmc run --collection school --env Dev --data dataTable
```

```
🚀 Running school
Env: Dev
Iterations: 1
Total Requests: 2

→ GET    https://api.example.com/users
  200 OK · 96ms
▸ Get Users [Itr. 1]
  ✔ Status code is 200

→ POST   https://api.example.com/users
  201 Created · 143ms
▸ Create User [Itr. 1]
  ✖ Returns the new user id

Finished in 1s
Total Requests: 2
Tests: 1 passed, 1 failed
```

A JSON and an HTML report are saved to `reports/` in the folder you ran `pmc` from.

## Exit codes

A run passes or fails on your assertions, not on status codes, because a `401` can be exactly what a negative test expects.

| Code | Meaning |
| ---- | ------- |
| `0`  | Every assertion passed. A request with no assertions counts as passed. |
| `1`  | An assertion failed, a request got no response, or the run could not start or finish. |

## `pmc run` options

| Option | Description |
| ------ | ----------- |
| `-c, --collection <name>` | Collection to run (or first positional argument) |
| `-e, --env <name>` | Environment (or second positional argument) |
| `-d, --data <name>` | Data table to iterate over (or third positional argument) |
| `-r, --report <name>` | Report file name |
| `-s, --secret <name=value>` | Value for a secret variable (repeatable) |
| `--certificates <file>` | Client certificates config. Default: `.postmate/certificates.json` |
| `--proxy <url>` | Proxy URL. Default: `HTTPS_PROXY` / `HTTP_PROXY` |
| `--proxy-bypass <hosts>` | Comma-separated hosts that skip the proxy |
| `--ca-bundle <file>` | Extra CA bundle (PEM) to trust |
| `--insecure` | Do not verify server TLS certificates |

## Secrets

Secret values are never stored in your environment files. Pass them with `--secret`, or with `POSTMATE_SECRET_<NAME>` environment variables in CI:

```bash
pmc run school QA --secret apiToken=abc123
POSTMATE_SECRET_APITOKEN=abc123 pmc run school QA
```

The variable name is uppercased and other characters become `_`, so `aws-secret` is read from `POSTMATE_SECRET_AWS_SECRET`.

## AI agents: `pmc mcp`

Starts an MCP server over stdio, so an agent such as GitHub Copilot CLI can send your saved requests:

```bash
pmc mcp --env QA
```

The agent can only send requests that are already saved in your collections. Anything other than GET, HEAD and OPTIONS is blocked unless you pass `--allow-mutations`. The connection and secret options of `pmc run` work here too.

## GitHub Actions

```yaml
- uses: actions/setup-node@v5
  with:
    node-version: "22"
- run: npm install -g @postmate/cli
- run: pmc run --collection school --env QA
  env:
    POSTMATE_SECRET_APITOKEN: ${{ secrets.API_TOKEN }}
```

The step fails if an assertion fails or a request gets no response.

[Full CLI reference →](https://www.postmateclient.com/ci-cd/cli-reference)

## What is open source

This repository, the `pmc` command line tool, is open source under the [MIT license](LICENSE). It runs requests through [`@postmate/core`](https://www.npmjs.com/package/@postmate/core), a separate package that is not open source. The Postmate Client VS Code extension is not open source either.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).
