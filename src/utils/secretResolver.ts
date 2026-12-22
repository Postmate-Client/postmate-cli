import type { SecretResolver } from '@postmate/core';

/**
 * CLI-side secret resolution.
 *
 * Env files store secret variables as { "$secret": true } markers — the
 * value never lives in the file. In VS Code the value comes from the OS
 * keychain; in the CLI (local runs and CI) it comes from, in order:
 *
 *   1. --secret name=value flags        (explicit, wins)
 *   2. POSTMATE_SECRET_<NAME> env vars  (what CI systems inject)
 *
 * Variable names are normalized for the env-var form because shells
 * can't express hyphens/dots: "aws-secret" → POSTMATE_SECRET_AWS_SECRET.
 */

export function toEnvVarName(varName: string): string {
    return 'POSTMATE_SECRET_' + varName.toUpperCase().replace(/[^A-Z0-9]/g, '_');
}

/** Parse repeatable --secret flags: ["apiToken=abc", "aws-secret=xyz"] */
export function parseSecretFlags(pairs: string[] | undefined): Map<string, string> {
    const out = new Map<string, string>();
    for (const pair of pairs ?? []) {
        const idx = pair.indexOf('=');
        if (idx <= 0) {
            throw new Error(
                `Invalid --secret "${pair}" — expected format: --secret name=value`
            );
        }
        // value may itself contain '=' (e.g. base64) — split on first only
        out.set(pair.slice(0, idx), pair.slice(idx + 1));
    }
    return out;
}

export function buildCliSecretResolver(flagSecrets: Map<string, string>): SecretResolver {
    return async (_envName: string, varName: string) => {
        if (flagSecrets.has(varName)) {
            return flagSecrets.get(varName);
        }
        return process.env[toEnvVarName(varName)];
    };
}
