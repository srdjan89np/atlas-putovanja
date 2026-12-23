// Pokreće probe.js u WebView-u preko Chrome DevTools protokola (adb forward na tcp:9222).
import fs from "node:fs";
const list = await (await fetch("http://127.0.0.1:9222/json")).json();
const page = list.find(p => p.type === "page" && /localhost/.test(p.url)) || list[0];
console.log("page:", page && page.url);
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0; const wait = new Map();
const send = (method, params = {}) => new Promise(ok => { const i = ++id; wait.set(i, ok); ws.send(JSON.stringify({ id: i, method, params })); });
ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); }
  if (m.method === "Runtime.consoleAPICalled") console.log("console." + m.params.type + ":", m.params.args.map(a => a.value ?? a.description).join(" "));
  if (m.method === "Runtime.exceptionThrown") console.log("exception:", JSON.stringify(m.params.exceptionDetails).slice(0, 400)); };
await new Promise(ok => ws.onopen = ok);
await send("Runtime.enable");
const r = await send("Runtime.evaluate", { expression: fs.readFileSync(process.argv[2], "utf8"), awaitPromise: true, returnByValue: true, timeout: 120000 });
console.log("RESULT:", r.result && r.result.result ? r.result.result.value : JSON.stringify(r).slice(0, 1500));
ws.close(); process.exit(0);
