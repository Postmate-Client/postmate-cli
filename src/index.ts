#!/usr/bin/env node
import {Command} from 'commander';
import chalk from 'chalk';
import fs from "fs";
import path from "path";
import {createRequire} from 'module';

const require = createRequire(import.meta.url);
const pkg = require('../package.json');
import {registerMcpCommand} from './mcpCommand.js';
import {addConnectionOptions, createCliContext} from './utils/context.js';
import {colorStatus} from './utils/cliLogger.js';

const program = new Command();

program.name('pmc')
    .description('Postmate CLI')
    .version(pkg.version);

const runCommand = program.command('run')
    .description('Run a Postmate collection')
    .argument('[collection]', 'collection name')
    .argument('[env]', 'environment name')
    .argument('[data]', 'data table name')
    .option('-c, --collection <name>', 'collection name')
    .option('-e, --env <name>', 'environment name')
    .option('-d, --data <name>', 'data table name')
    .option('-r, --report <name>', 'custom report file name')
    .option('-s, --secret <name=value...>', 'secret variable value (repeatable); also read from POSTMATE_SECRET_<NAME> env vars');

addConnectionOptions(runCommand)
    .action(async (collectionArg, envArg, dataArg, options) => {
        try {
            const collection = options.collection ?? collectionArg;
            const env = options.env ?? envArg;
            const data = options.data ?? dataArg;
            const reportOption: string | undefined = options.report;

            if (!collection) {
                console.error('Error: Collection name is required');
                process.exit(1);
            }

            const coreContext = createCliContext(options);

            const runner = coreContext.collectionRunner;
            let hasFailures = false;
            let passedTests = 0;
            let failedTestCount = 0;

            const collectionObj =
                await coreContext.collectionManager.getCollectionByName(collection);
            if (!collectionObj) {
                throw new Error(`Collection not found: ${collection}`);
            }

            await runner.run(
                {
                    collectionName: collection,
                    containerId: collectionObj.id,
                    requestIds: [],
                    env: env,
                    iterations: 1,
                    delayMs: 0,
                    dataTableName: data
                },
                {
                    onRunStart: (info) => {
                        console.log(chalk.bold(`🚀 Running ${info.collectionName}`));
                        console.log(`Env: ${info.env ?? '(none)'}`);
                        console.log(`Iterations: ${info.iterations}`);
                        console.log(`Total Requests: ${info.totalRequests}`);
                    },

                    // Pass/fail comes only from assertions, never from the status code:
                    // a 400/401 can be the expected result of a negative test.
                    onRequestEnd: (info) => {
                        const res = info.response;
                        const statusCode = res?.status;
                        const testResult = res?.testResult ?? [];
                        const failedTests = testResult.filter(tr => tr.status !== 'Passed');

                        // No response at all (TLS handshake failed, DNS, connection refused, timeout):
                        // there is nothing to assert on, so the run can't be trusted
                        const noResponse = !res || typeof statusCode !== 'number' || statusCode === 0;

                        console.log(`${chalk.bold(`▸ ${info.request.name}`)} ${chalk.dim(`[Itr. ${info.iteration + 1}]`)}`);
                        if (noResponse) console.log(`  ${colorStatus(statusCode)}`);
                        if (!testResult.length) console.log(chalk.dim('  no assertions'));
                        testResult.forEach(tr => {
                            const ok = tr.status === 'Passed';
                            if (ok) passedTests++; else failedTestCount++;
                            console.log(`  ${ok ? chalk.green('✔') : chalk.red('✖')} ${ok ? tr.description : chalk.red(tr.description)}`);
                        });
                        
                        if (failedTests.length || noResponse) {
                            hasFailures = true;
                        }
                    },

                    onComplete: async (info) => {
                        const seconds = Math.floor(info.durationMs / 1000);
                        console.log(`\nFinished in ${seconds}s`);
                        console.log(`Total Requests: ${info.totalRequests}`);
                        console.log(failedTestCount
                            ? chalk.red.bold(`Tests: ${passedTests} passed, ${failedTestCount} failed`)
                            : chalk.green.bold(`Tests: ${passedTests} passed`));

                        const reportsDir = path.join(process.cwd(), "reports");
                        if (!fs.existsSync(reportsDir)) {
                            fs.mkdirSync(reportsDir, {recursive: true});
                        }

                        let fileName: string;
                        if (reportOption) {
                            fileName = reportOption.endsWith(".html")
                                ? reportOption.slice(0, -".html".length)
                                : reportOption;
                        } else {
                            const timestamp = new Date()
                                .toISOString()
                                .replace(/:/g, "-");
                            fileName = `${collection}-${env ?? 'noenv'}-${timestamp}`;
                        }

                        const jsonFilePath = path.join(reportsDir, fileName + '.json');
                        const htmlFilePath = path.join(reportsDir, fileName + '.html');

                        fs.writeFileSync(jsonFilePath, JSON.stringify(info.reportJson, null, 2), "utf-8");
                        console.log(`Report saved: ${jsonFilePath}`);

                        fs.writeFileSync(htmlFilePath, info.htmlReport, "utf-8");
                        console.log(`HTML Report saved: ${htmlFilePath}`);
                    },

                    onError: (err: any) => {
                        console.error(chalk.red(`\n✖ Run failed: ${err?.message ?? err}`));
                        if (err?.code) console.error(chalk.dim(`  code: ${err.code}`));
                        // Full error (stack + request, which can include auth headers) only when asked for
                        if (process.env.PMC_DEBUG) console.error(err);
                        process.exit(1);
                    }
                }
            );
            process.exit(hasFailures ? 1 : 0);

        } catch (err: any) {
            console.error(err.message || err);
            process.exit(1);
        }
    });

registerMcpCommand(program, pkg.version);

await program.parseAsync(process.argv);