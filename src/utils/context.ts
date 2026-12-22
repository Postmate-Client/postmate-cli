// src/utils/context.ts
import path from 'path';
import { Command } from 'commander';
import { CoreContext } from '@postmate/core';
import { findPostmateRoot } from './project.js';
import { cliLogger } from './cliLogger.js';
import { parseSecretFlags, buildCliSecretResolver } from './secretResolver.js';
import type { CoreLogger } from '@postmate/core';
import fs from "fs";

export interface ConnectionFlags {
    secret?: string[];
    certificates?: string;
    proxy?: string;
    proxyBypass?: string;
    caBundle?: string;
    insecure?: boolean;
}

export function addConnectionOptions(cmd: Command): Command {
    return cmd
        .option('--certificates <file>', 'client certificates config (default: <project>/certificates.json)')
        .option('--proxy <url>', 'proxy URL (default: HTTPS_PROXY / HTTP_PROXY)')
        .option('--proxy-bypass <hosts>', 'comma-separated hosts that skip the proxy (merged with NO_PROXY)')
        .option('--ca-bundle <file>', 'extra CA bundle (PEM) to trust, e.g. a corporate root CA')
        .option('--insecure', 'do not verify server TLS certificates');
}

export function createCliContext(flags: ConnectionFlags, logger: CoreLogger = cliLogger): CoreContext {
    const abs = (p?: string) => (p ? path.resolve(p) : undefined);
    
    if (flags.certificates && !fs.existsSync(path.resolve(flags.certificates))) {
        throw new Error(`Certificates file not found: ${path.resolve(flags.certificates)}`);
    }
    
    return new CoreContext({
        baseDir: findPostmateRoot(),
        logger,
        secretResolver: buildCliSecretResolver(parseSecretFlags(flags.secret)),
        certificatesFile: abs(flags.certificates),
        proxy: {
            enabled: true,
            url: flags.proxy,
            noProxy: flags.proxyBypass,
            caBundlePath: abs(flags.caBundle),
            strictSSL: !flags.insecure,
        },
    });
}