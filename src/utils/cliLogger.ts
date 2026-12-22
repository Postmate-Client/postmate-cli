import chalk from 'chalk';
import { STATUS_CODES } from 'http';
import type { CoreLogger } from '@postmate/core';

const METHOD_COLORS: Record<string, typeof chalk> = {
    GET: chalk.green,
    POST: chalk.yellow,
    PUT: chalk.blue,
    PATCH: chalk.magenta,
    DELETE: chalk.red,
};

/** Status is information only. Pass/fail comes from assertions, so no ✔/✖ here. */
export function colorStatus(status: number | string | undefined): string {
    if (typeof status !== 'number' || status === 0) return chalk.red.bold('no response');
    const text = `${status} ${STATUS_CODES[status] ?? ''}`.trim();
    if (status < 300) return chalk.green(text);
    if (status < 400) return chalk.cyan(text);
    if (status < 500) return chalk.yellow(text);
    return chalk.red(text);
}

export const cliLogger: CoreLogger = {
    onRequestStart(info) {
        const method = info.method.toUpperCase();
        const color = METHOD_COLORS[method] ?? chalk.white;
        console.log(`\n${chalk.dim('→')} ${color.bold(method.padEnd(6))} ${info.url}`);
    },

    onRequestEnd(info) {
        console.log(`  ${colorStatus(info.status)} ${chalk.dim(`· ${info.responseTime}ms`)}`);
    },

    onRedirect(info) {
        console.log(chalk.dim(`  ↪ ${info.status} → ${info.to}`));
    },

    onScriptLog(msg) {
        console.log(chalk.dim(`   [log] ${msg}`));
    },

    onScriptWarn(msg) {
        console.warn(chalk.yellow(`   [warn] ${msg}`));
    },

    onScriptError(msg) {
        console.error(chalk.red(`   [error] ${msg}`));
    },

    onWarn(msg) {
        console.error(chalk.yellow(`⚠ ${msg}`));
    },
};