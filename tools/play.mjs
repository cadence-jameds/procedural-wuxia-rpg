// Serve exactly the compiled player files on loopback. No network dependencies.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
const root = join(dirname(fileURLToPath(import.meta.url)), "dist");
const assets = readdirSync(join(root, "assets")).filter((name) =>
  /^index-[\w-]+\.(css|js)$/.test(name),
);
const files = new Map(
  ["index.html", "sw.js", ...assets.map((name) => "assets/" + name)].map(
    (name) => ["/" + name, readFileSync(join(root, name))],
  ),
);
const port = Number(process.env.QINGXI_PORT || 4178);
createServer((req, res) => {
  const key = req.url === "/" ? "/index.html" : req.url;
  if (
    !files.has(key) ||
    !["GET", "HEAD"].includes(req.method) ||
    !["localhost:" + port, "127.0.0.1:" + port].includes(req.headers.host)
  ) {
    res.writeHead(404).end();
    return;
  }
  const type = key.endsWith(".css")
    ? "text/css"
    : key.endsWith(".js")
      ? "text/javascript"
      : "text/html";
  res
    .writeHead(200, {
      "Content-Type": type + "; charset=utf-8",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    })
    .end(files.get(key));
}).listen(port, "127.0.0.1", () => {
  const local = "http://127.0.0.1:" + port + "/";
  console.log("青溪行記　" + local + "　按 Ctrl+C 關閉");
  if (process.platform === "win32" && process.argv.includes("--open")) {
    spawn("rundll32.exe", ["url.dll,FileProtocolHandler", local], {
      windowsHide: true,
      stdio: "ignore",
    }).on("error", () => console.log("請在瀏覽器開啟 " + local));
  }
});
