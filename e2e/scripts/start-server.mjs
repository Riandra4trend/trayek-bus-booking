import { execFileSync, execSync, spawn } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";

const root = path.join(import.meta.dirname, "..", "..");
const api = path.join(root, "api");
const state = path.join(root, "e2e", ".state");
const port = process.env.E2E_PORT ?? "8788";
const onWindows = process.platform === "win32";

const quote = (value) => (/[\s"]/.test(value) ? `"${value}"` : value);
const commandLine = (command, args) => [command, ...args.map(quote)].join(" ");
const run = (command, args, cwd) =>
	onWindows
		? execSync(commandLine(command, args), { cwd, stdio: "inherit" })
		: execFileSync(command, args, { cwd, stdio: "inherit" });

rmSync(state, { recursive: true, force: true });
run("node", [path.join(api, "scripts", "generate-dev-vars.mjs")], root);
run("npm", ["run", "build", "-w", "@trayek/web"], root);
run("npx", ["wrangler", "d1", "migrations", "apply", "DB", "--local", "--persist-to", state], api);

const devArgs = ["wrangler", "dev", "--port", port, "--ip", "127.0.0.1", "--persist-to", state];
const server = onWindows
	? spawn(commandLine("npx", devArgs), { cwd: api, stdio: "inherit", shell: true })
	: spawn("npx", devArgs, { cwd: api, stdio: "inherit" });
const stop = () => server.kill();
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
server.on("exit", (code) => process.exit(code ?? 0));
