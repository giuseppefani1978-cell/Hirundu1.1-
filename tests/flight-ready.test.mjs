import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

for (const level of [4,6,8]) {
  test(`flight ${level}: an early tap cannot activate the flight before the scripts run`, async () => {
    const html = await readFile(new URL(`../public/level${level}-flight/index.html`, import.meta.url), 'utf8');
    // Simulate a slow connection: the HTML is painted before game.js arrives.
    const dom = new JSDOM(html);
    try {
      const button = dom.window.document.querySelector('#start');
      assert.ok(button.disabled);
      assert.ok(button.textContent.trim());
      let clicks = 0;
      button.addEventListener('click', () => clicks++);
      button.click();
      assert.equal(clicks, 0);
    } finally { dom.window.close(); }
  });
}
