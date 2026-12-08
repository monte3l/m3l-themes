#!/usr/bin/env node
/**
 * The `m3l-themes` executable: runs the install command against the real
 * host and sets the process exit code.
 */
import { defaultContext, run } from "./cli.js";

process.exitCode = await run(process.argv.slice(2), defaultContext());
