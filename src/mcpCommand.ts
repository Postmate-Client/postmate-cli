// pmc: src/mcpCommand.ts

import type { Command } from 'commander';
import type { CoreLogger } from '@postmate/core';
import {
    startStdioMcpServer,
    createSendRequest,
    ResponseStore,
    stderrLogger,
    type SendHost,
} from '@postmate/core/mcp';
import { findPostmateRoot } from './utils/project.js';
import { addConnectionOptions, createCliContext } from './utils/context.js';

const CLI_SECTION =
    'You are running headless, typically in CI. There are no request panels and no '
    + 'user to ask, so never wait for or ask for confirmation. send_request runs '
    + 'requests saved in the Postmate project, addressed as "CollectionName.RequestName", '
    + 'and returns the response directly. If a request is blocked or fails, report it '
    + 'as such and continue with the next step or scenario.';

/** Core logger for MCP mode. stdout carries JSON-RPC, so everything goes to stderr, uncolored. */
const stderrCoreLogger: CoreLogger = {
    onRequestStart: (info) => console.error(`[pmc] --> ${info.method} ${info.url}`),
    onRequestEnd: (info) => console.error(`[pmc] <-- ${info.status} (${info.responseTime ?? '?'}ms)`),
    onRedirect: (info) => console.error(`[pmc] ↪ ${info.status} ${info.to}`),
    onScriptLog: (msg) => console.error(`[pmc] log: ${msg}`),
    onScriptWarn: (msg) => console.error(`[pmc] warn: ${msg}`),
    onScriptError: (msg) => console.error(`[pmc] error: ${msg}`),
    onWarn: (msg) => console.error(`[pmc] ⚠ ${msg}`),
};

export function registerMcpCommand(program: Command, version: string) {
    const mcpCommand = program
        .command('mcp')
        .description('Start the Postmate MCP server over stdio (for AI agents in CI)')
        .option('-e, --env <name>', 'default environment for requests that do not name one')
        .option('--allow-mutations', 'allow non-GET/HEAD/OPTIONS requests (off by default)', false)
        .option('-s, --secret <name=value...>', 'secret variable value (repeatable); also read from POSTMATE_SECRET_<NAME> env vars');

    addConnectionOptions(mcpCommand)
        .action(async (options) => {
            try {
                const baseDir = findPostmateRoot();
                const coreContext = createCliContext(options, stderrCoreLogger);

                const allowMutations: boolean = !!options.allowMutations;
                const defaultEnv: string | undefined = options.env;

                const cliSendHost: SendHost = {
                    getEngine: () => coreContext.apiEngine,
                    getRequestByPath: (p) => coreContext.collectionManager.getRequestByPath(p),
                    prepareForSend: (saved) => {
                        const req = { ...saved };
                        if (!req.env && defaultEnv) { req.env = defaultEnv; }
                        return req;
                    },
                    getActiveEnvName: async () => defaultEnv,
                    // Policy stays in core: it asks, the flag answers.
                    confirmMutations: () => true,
                    confirm: async (info) => {
                        stderrLogger.info(
                            `[pmc] ${info.method} ${info.requestPath} -> ${allowMutations ? 'allowed' : 'blocked'} (--allow-mutations)`,
                        );
                        return allowMutations;
                    },
                };

                const store = new ResponseStore();

                await startStdioMcpServer({
                    store,
                    logger: stderrLogger,
                    version,
                    hostInstructions: CLI_SECTION,
                    panelTools: false,
                    sendRequest: createSendRequest(cliSendHost, store),
                });

                stderrLogger.info(
                    `[pmc] MCP server ready (project=${baseDir}, env=${defaultEnv ?? 'project default'}, `
                    + `mutations=${allowMutations ? 'allowed' : 'blocked'})`,
                );
                // Do NOT process.exit: stdio keeps the process alive until the agent disconnects.
            } catch (err: any) {
                console.error(`[pmc] failed to start MCP server: ${err?.message ?? err}`);
                process.exit(1);
            }
        });
}