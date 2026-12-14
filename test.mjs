import { unzipSync } from "fflate";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const p = await browser.newPage({ viewport: { width: 1300, height: 860 } });
  p.on("pageerror", console.error);
  p.on("console", (m) => console.log(m.text().slice(0, 200)));
  p.setDefaultTimeout(5000);
  await p.context().setOffline(true);
  await p.goto(new URL("Luau Code Analyzer.html", import.meta.url).href);
  const done = () => p.getByText("Analysis complete").waitFor();
  await done();
  await p.evaluate(() => document.fonts.ready);
  console.log(await p.locator("aside").innerText());
  await p.screenshot({ path: "preview.png" });
  await done();
  await p.locator("#skill").click();
  const skillFile = p.waitForEvent("download");
  await p.locator("#saveSkill").click();
  const archive = await skillFile;
  assert.equal(archive.suggestedFilename(), "luau-refactor.zip");
  const entries = unzipSync(readFileSync(await archive.path()));
  assert.equal(Object.keys(entries).length, 7);
  for (const [name, data] of Object.entries(entries)) {
    const file = name.startsWith("luau-refactor/assets/")
      ? name.slice("luau-refactor/assets/".length)
      : "skills/" + name;
    assert.deepEqual(Buffer.from(data), readFileSync(file));
  }
  await p.keyboard.press("Escape");
  await p.locator(".issue").first().click();
  assert.match(await p.locator("#pos").innerText(), /Ln 11/);
  let index = 0;
  for (const [src, n] of [
    ["--!strict\nlocal a: number = true\nreturn a", 1],
    ["local =", 1],
    ["-- print(1)\nreturn 4", 0],
  ]) {
    await p.locator("#file").setInputFiles({
      name: "test" + ++index + ".luau",
      mimeType: "text/plain",
      buffer: Buffer.from(src),
    });
    await p.getByText("test" + index + ".luau", { exact: true }).waitFor();
    await done();
    console.log(await p.locator("aside").innerText());
    if (n) assert.ok(await p.locator(".error.issue").count());
    else assert.equal(await p.locator(".issue").count(), 0);
  }
  await p.locator("#auto").uncheck({ force: true });
  await p.locator(".cm-content").click();
  await p.keyboard.press("Control+a");
  await p.keyboard.insertText("print(7)");
  await p.keyboard.press("Control+Enter");
  await done();
  assert.equal(await p.locator(".issue.info").count(), 1);
  const download = p.waitForEvent("download");
  await p.locator("#report").click();
  assert.equal((await download).suggestedFilename(), "diagnostics.json");
  const elapsed = () => p.locator("#elapsed").innerText();
  const before = p.workers()[0];
  await p.locator("#run").click();
  await done();
  assert.equal(p.workers()[0], before);
  console.log("Warm analysis:", await elapsed());
  p.on("dialog", (d) => d.accept());
  await p.locator("#file").setInputFiles({
    name: "many.luau",
    mimeType: "text/plain",
    buffer: Buffer.from("print(1)\n".repeat(500)),
  });
  await p.getByText("many.luau", { exact: true }).waitFor();
  await done();
  assert.equal(await p.locator("#total").innerText(), "500");
  assert.equal(await p.locator(".issue").count(), 60);
  await p.getByText("Show more", { exact: false }).click();
  assert.equal(await p.locator(".issue").count(), 120);
  await p.locator("nav .error").click();
  assert.equal(await p.locator(".issue").count(), 0);
  await p.locator("#sample").click();
  await done();
  await p.setViewportSize({ width: 375, height: 780 });
  await p.waitForTimeout(200);
  assert.ok(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await p.screenshot({ path: "phone.png" });
} finally {
  await browser.close();
}
