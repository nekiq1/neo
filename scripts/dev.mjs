import { spawn } from "node:child_process";
const run = (cmd, args) => spawn(cmd, args, { stdio: "inherit", shell: process.platform === "win32" });
const api = run("node", ["server/index.js"]);
const web = run("npx", ["vite"]);
const stop = () => { api.kill(); web.kill(); process.exit(); };
process.on("SIGINT", stop); web.on("exit", stop);
