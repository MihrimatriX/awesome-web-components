// Takes the still pictures of the demo site's gallery: public/posters/<slug>.webp
//   npm run posters                     the ones that are missing
//   npm run posters -- flip-cards ...   these, again
//   npm run posters -- --all            every one, again
// Needs Chrome, Edge or Chromium; set CHROME_PATH if it is not found.
import { spawn } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "vite";

const OUT = "public/posters";
/** The same size as POSTER_WIDTH and POSTER_HEIGHT in src/site/catalogue.ts. */
const SIZE = { width: 720, height: 450 };
const BROWSERS = 6;
const SETTLE_MS = 2000;

const BROWSER_PATHS = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(check, what) {
  for (let tries = 0; tries < 150; tries += 1) {
    const value = await check();
    if (value) return value;
    await sleep(100);
  }
  throw new Error(`Gave up waiting for ${what}`);
}

/** Starts a private headless browser and returns a way to send it DevTools commands. */
async function openBrowser(path) {
  const profile = mkdtempSync(join(tmpdir(), "posters-"));
  const child = spawn(
    path,
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--mute-audio",
      "--hide-scrollbars",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let send;
  const close = async () => {
    const gone = new Promise((resolve) => child.once("exit", resolve));
    // Asked to close, the browser ends its helper processes too; killed, it can leave them behind.
    send?.("Browser.close").catch(() => {});
    await Promise.race([gone, sleep(3000)]);
    child.kill();
    try {
      await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    } catch {
      console.warn(`Could not delete ${profile}`);
    }
  };

  try {
    const portFile = join(profile, "DevToolsActivePort");
    const port = await until(
      () => existsSync(portFile) && readFileSync(portFile, "utf8").split("\n")[0],
      "the browser",
    );
    const page = await until(async () => {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      return targets.find((target) => target.type === "page");
    }, "a tab");

    const socket = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.onopen = resolve;
      socket.onerror = reject;
    });
    const waiting = new Map();
    let id = 0;
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      const call = waiting.get(message.id);
      if (!call) return;
      waiting.delete(message.id);
      if (message.error) call.reject(new Error(message.error.message));
      else call.resolve(message.result);
    };
    send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        id += 1;
        waiting.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params }));
      });
    return { send, close };
  } catch (error) {
    await close();
    throw error;
  }
}

async function takePoster({ send }, origin, slug) {
  await send("Page.navigate", { url: `${origin}?view=${slug}` });
  const evaluate = async (expression) =>
    (await send("Runtime.evaluate", { expression, returnByValue: true })).result.value;
  await until(
    () =>
      evaluate(
        `location.search === "?view=${slug}" && Boolean(document.querySelector(".full-view .mxac-root"))`,
      ),
    slug,
  );
  await sleep(SETTLE_MS);
  const { data } = await send("Page.captureScreenshot", { format: "webp", quality: 80 });
  writeFileSync(join(OUT, `${slug}.webp`), Buffer.from(data, "base64"));
}

const read = (file) => readFileSync(file, "utf8");
const slugs = [
  read("src/showcaseItems.tsx"),
  ...readdirSync("src/showcase/items").map((file) => read(`src/showcase/items/${file}`)),
].flatMap((source) => [...source.matchAll(/^\s+slug: "([^"]+)"/gm)].map((match) => match[1]));

const wanted = process.argv.slice(2).filter((argument) => !argument.startsWith("--"));
const unknown = wanted.filter((slug) => !slugs.includes(slug));
if (unknown.length > 0) throw new Error(`No such component: ${unknown.join(", ")}`);

const queue = process.argv.includes("--all")
  ? slugs
  : wanted.length > 0
    ? wanted
    : slugs.filter((slug) => !existsSync(join(OUT, `${slug}.webp`)));
const browserPath = BROWSER_PATHS.find((path) => path && existsSync(path));
if (!browserPath) throw new Error("No Chrome, Edge or Chromium found. Set CHROME_PATH.");

mkdirSync(OUT, { recursive: true });
const server = await createServer({
  server: { host: "127.0.0.1", port: 5350, hmr: false },
  logLevel: "error",
});
await server.listen();
const origin = server.resolvedUrls.local[0];
const failed = [];
let next = 0;

await Promise.all(
  Array.from({ length: Math.min(BROWSERS, queue.length) }, async () => {
    const browser = await openBrowser(browserPath);
    try {
      await browser.send("Emulation.setDeviceMetricsOverride", {
        ...SIZE,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await browser.send("Emulation.setFocusEmulationEnabled", { enabled: true });
      while (next < queue.length) {
        const slug = queue[next];
        next += 1;
        await takePoster(browser, origin, slug).catch((error) => failed.push(`${slug}: ${error}`));
      }
    } finally {
      await browser.close();
    }
  }),
);
await server.close();

console.log(`${queue.length - failed.length} posters in ${OUT}`);
if (failed.length > 0) {
  console.error(failed.join("\n"));
  process.exitCode = 1;
}
