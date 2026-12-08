import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright-core";
import {
  ELEMENT_PICK_CANCEL_SCRIPT,
  ELEMENT_PICK_RESULT_SCRIPT,
  ELEMENT_PICK_START_SCRIPT,
  elementPickClip,
  elementPickState,
  parseElementPickRaw,
} from "../src/backend/browser-element-pick";

const OUT = resolve(import.meta.dirname, "../.mesthibot-build/browser-element-pick-e2e");
const executable = process.argv.find((value) => value.startsWith("--browser-executable="))?.split("=")[1];

const PAGE = `<!doctype html><html><body style="margin:0;font-family:sans-serif">
<main><section class="hero top"><h1>Build faster</h1><button id="buy">Buy now</button></section>
<section class="hero"><p>Second   block
text</p></section></main>
<script>window.pageClicks = 0; document.addEventListener("click", () => { window.pageClicks += 1; });</script>
</body></html>`;

const browser = await chromium.launch(executable ? { executablePath: executable } : { channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 768, height: 600 } });
  await page.setContent(PAGE);

  await page.evaluate(ELEMENT_PICK_START_SCRIPT);
  assert.deepEqual(await page.evaluate(ELEMENT_PICK_RESULT_SCRIPT), { state: "pending" });
  await page.mouse.move(40, 120);
  const paragraph = await page.locator("p").boundingBox();
  assert.ok(paragraph);
  await page.mouse.click(paragraph.x + 5, paragraph.y + 5);
  const raw = parseElementPickRaw(await page.evaluate(ELEMENT_PICK_RESULT_SCRIPT));
  assert.equal(raw?.state, "done");
  assert.ok(raw?.pick);
  assert.equal(raw.pick.tag, "p");
  assert.equal(raw.pick.text, "Second block text");
  assert.equal(raw.pick.viewportWidth, 768);
  assert.equal(await page.evaluate("window.pageClicks"), 0);
  const chosen = await page.evaluate((selector) => document.querySelector(selector)?.textContent, raw.pick.selector);
  assert.match(chosen ?? "", /Second/);
  assert.ok(elementPickClip(raw.pick.rect, raw.pick.viewportWidth, raw.pick.viewportHeight));
  const state = elementPickState(raw, null);
  assert.equal(state.state, "done");
  assert.equal(await page.evaluate(ELEMENT_PICK_RESULT_SCRIPT), null);

  await page.evaluate(ELEMENT_PICK_START_SCRIPT);
  const button = await page.locator("#buy").boundingBox();
  assert.ok(button);
  await page.mouse.click(button.x + 3, button.y + 3);
  const buttonPick = parseElementPickRaw(await page.evaluate(ELEMENT_PICK_RESULT_SCRIPT));
  assert.equal(buttonPick?.pick?.selector, "#buy");

  await page.evaluate(ELEMENT_PICK_START_SCRIPT);
  await page.keyboard.press("Escape");
  assert.deepEqual(parseElementPickRaw(await page.evaluate(ELEMENT_PICK_RESULT_SCRIPT)), {
    state: "cancelled",
    pick: null,
  });

  await page.evaluate(ELEMENT_PICK_START_SCRIPT);
  await page.evaluate(ELEMENT_PICK_CANCEL_SCRIPT);
  await page.mouse.click(button.x + 3, button.y + 3);
  assert.equal(await page.evaluate("window.pageClicks"), 1);
  const leftover = await page.evaluate(
    () => [...document.querySelectorAll("div")].filter((element) => element.style.zIndex === "2147483647").length,
  );
  assert.equal(leftover, 0);

  mkdirSync(OUT, { recursive: true });
  writeFileSync(
    join(OUT, "report.json"),
    `${JSON.stringify({ ok: true, selector: raw.pick.selector, button: buttonPick?.pick?.selector }, null, 2)}\n`,
  );
  process.stdout.write(`browser element pick e2e passed: ${join(OUT, "report.json")}\n`);
} finally {
  await browser.close();
}
