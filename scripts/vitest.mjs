// Starts Vitest from the project's real, on-disk path.
//
// On Windows a terminal can report the folder as "c:\..." instead of "C:\...".
// Vitest then loads its runner from file:///c:/... while Vite resolves the
// tests' `import "vitest"` to file:///C:/...; Node treats those as two
// different modules, and every test file fails with "Cannot read properties
// of undefined (reading 'config')". Switching to the real path first gives
// both sides the same spelling. Arguments are passed through to Vitest.
import { realpathSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = realpathSync.native(fileURLToPath(new URL("..", import.meta.url)));
process.chdir(projectRoot);

const vitestCli = realpathSync.native(`${projectRoot}/node_modules/vitest/vitest.mjs`);
await import(pathToFileURL(vitestCli).href);
