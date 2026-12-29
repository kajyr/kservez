const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const path = require("node:path");

const server = require("../src/server");

async function start(t, options) {
  const lines = [];
  t.mock.method(console, "log", (...args) => lines.push(args.join(" ")));
  const s = server({
    port: 0,
    publicPath: path.join(__dirname, "../public"),
    proxy: [],
    ...options,
  });
  t.after(() => s.close());
  await once(s, "listening");
  return { lines, url: `http://127.0.0.1:${s.address().port}` };
}

test("verbose logs completed requests without query strings", async (t) => {
  const { lines, url } = await start(t, { verbose: true });
  lines.length = 0;

  const page = await fetch(url + "/");
  assert.equal(page.status, 200);
  await page.text();
  const missing = await fetch(url + "/missing?token=private", { method: "POST" });
  assert.equal(missing.status, 404);
  await missing.text();

  assert.deepEqual(lines, ["GET / 200", "POST /missing 404"]);
});

test("the default prints only the startup banner", async (t) => {
  const { lines, url } = await start(t, {});
  assert.ok(lines.some((line) => line.startsWith("Serving ")));
  lines.length = 0;
  await (await fetch(url + "/")).text();
  assert.deepEqual(lines, []);
});

test("disabling verbose output also hides the banner", async (t) => {
  const { lines, url } = await start(t, { verbose: false });
  await (await fetch(url + "/")).text();
  assert.deepEqual(lines, []);
});
