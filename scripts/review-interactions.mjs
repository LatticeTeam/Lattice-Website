import assert from "node:assert/strict";
import { breakpoints } from "../src/styles/breakpoints.mjs";

const latest = "1.0.0-nightly-20261226-3950f423b243";
const earlier = "1.0.0-nightly-20261225-0123456789ab";
export function nightlyFixture(route) {
  return route.fulfill({
    contentType: "application/xml",
    body: `<metadata><versioning><latest>${latest}</latest><versions>
      <version>${earlier}</version><version>${latest}</version>
    </versions></versioning></metadata>`
  });
}

export async function checkInteractions({ browser, baseURL, check, interactions, engine }) {
  async function run(name, test, width = 1440, motion = "reduce") {
    const page = await browser.newPage({
      baseURL, viewport: { width, height: width < breakpoints.md * 16 ? 844 : 900 },
      hasTouch: width < breakpoints.lg * 16, reducedMotion: motion
    });
    page.setDefaultTimeout(8000);
    try {
      if (await check(page, name, () => test(page))) interactions.push(name);
    } finally {
      await page.close();
    }
  }

  await run("nightly", async page => {
    await page.route("**/maven-metadata.xml", nightlyFixture);
    await page.route("**/maven-metadata.xml", route => route.fulfill({ status: 503 }), { times: 1 });
    await page.goto("/downloads?version=missing");
    await page.click(".retry-btn");
    await page.waitForSelector(".release-note");
    assert.equal(await page.inputValue(".release-select select"), latest);
    await page.selectOption(".release-select select", earlier);
    await page.waitForURL(url => url.searchParams.get("version") === earlier);
    await page.waitForSelector(`.download-actions a.btn[href$="/lattice-${earlier}.jar"]`);
    assert.ok(await page.locator('.download-actions [href$="0123456789ab"]').isVisible());
    const active = page.locator('.code-panel:not([hidden]) code');
    assert.ok((await active.textContent()).includes(earlier));
    await page.getByRole("tab", { name: "Maven" }).click();
    await page.waitForSelector('.code-panel:not([hidden]) .language-xml');
    assert.ok((await active.textContent()).includes("<version>" + earlier + "</version>"));
  }, 390);

  await run("search", async page => {
    await page.route("**/search-index.zh.json", route => route.fulfill({ status: 500 }), { times: 1 });
    await page.goto("/missing");
    await page.click(".not-found-page button");
    await page.click(".search-empty button");
    await page.waitForSelector(".search-result-item");
    await page.focus("#search-input");
    await page.keyboard.press("ArrowDown");
    const item = page.locator(".search-result-item").nth(1);
    await page.waitForSelector('.search-result-item:nth-of-type(2)[data-active="true"]');
    const path = await item.getAttribute("href");
    await page.keyboard.press("Enter");
    await page.waitForURL(url => url.pathname === path);
    await page.waitForSelector(".docs-prose h1");
    await page.keyboard.press("/");
    await page.fill("#search-input", "zzzzzzz-no-match");
    await page.waitForSelector(".search-empty a");
    await page.keyboard.press("Escape");
    await page.waitForSelector("#search-dialog", { state: "hidden" });
    await page.keyboard.press("Control+k");
    await page.fill("#search-input", "WorldLights");
    await page.waitForSelector(".search-result-item mark");
    await page.keyboard.press("Escape");
    await page.waitForSelector("#search-dialog", { state: "hidden" });
    await page.click(".search-trigger");
    await page.waitForSelector("#search-dialog:modal");
    await page.keyboard.press("Escape");
    await page.waitForSelector(".search-trigger:focus");
  });

  await run("menu-and-theme", async page => {
    await page.goto("/en");
    await page.tap(".theme-trigger");
    await page.locator(".theme-option").last().tap();
    await page.waitForSelector('html[data-theme="dark"]');
    await page.reload();
    await page.waitForSelector('html[data-theme="dark"]');
    await page.tap(".menu-button");
    await page.tap('.site-menu a[href="/en/modules"]');
    await page.waitForSelector(".modules-page");
    await page.waitForSelector("#site-menu", { state: "hidden" });
    await page.tap(".lang-link");
    await page.waitForURL(url => url.pathname === "/modules");
    await page.waitForSelector('html[lang="zh-CN"]');
  }, 390, "no-preference");

  await run("module-filters", async page => {
    await page.goto("/en/modules");
    const input = page.locator(".filter-search input");
    await input.fill("no-matching-name");
    await page.click(".module-empty button");
    await page.waitForSelector(".module-card");
    await page.selectOption('[name="category"]', "rendering");
    await page.waitForSelector(".module-groups > section:only-child #modules-rendering");
    await input.pressSequentially(":modules:shader-v8");
    await page.waitForURL(url => url.searchParams.get("q") === ":modules:shader-v8" && url.searchParams.get("category") === "rendering");
    await page.waitForSelector(".module-card:only-child");
    assert.equal(await page.locator(".module-card").count(), 1);
    await page.click(".module-card");
    await page.waitForSelector(".docs-prose h1");
    await page.goBack();
    await page.waitForSelector(".module-card");
    assert.equal(await input.inputValue(), ":modules:shader-v8");
  }, 820);

  await run("code-and-config", async page => {
    // Test the clipboard payload without replacing the system clipboard.
    await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async value => { window.copied = value; } }
    }));
    await page.goto("/#starter");
    await page.waitForFunction(() => document.activeElement.id === "starter");
    await page.fill('[name="modId"]', "example_lamp");
    await page.fill('[name="groupId"]', "org.demo.lamp");
    await page.check('[name="features"][value="inject"]');
    await page.check('[name="buildMode"][value="local"]');
    const tabs = page.locator('.starter-layout [role="tab"]');
    await tabs.first().focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForSelector('.starter-layout [aria-selected="true"]:nth-child(2)');
    const panel = page.locator(".starter-layout .code-panel:not([hidden])");
    assert.match(await panel.locator("code").textContent(), /mavenLocal\(\)/);
    const y = await page.evaluate(() => scrollY);
    await page.keyboard.press("End");
    await page.waitForSelector(".starter-layout .code-panel:not([hidden]) .language-java");
    assert.ok(Math.abs(await page.evaluate(() => scrollY) - y) <= 2, "Tab selection scrolled the page");
    await panel.locator("button").click();
    await page.waitForFunction(() => window.copied);
    const code = await page.evaluate(() => window.copied);
    assert.match(code, /class ExampleLampMod/);
    assert.match(code, /package org\.demo\.lamp/);
    assert.match(code, /ModApplicationContext/);
    await page.click('[data-arch-node="resources"]');
    await page.waitForSelector('[data-arch-node="resources"][aria-pressed="true"]');
    await page.fill('[name="modId"]', "123! BAD");
    assert.equal(await page.getAttribute('[name="modId"]', "aria-invalid"), "true");
  }, 390);

  for (const width of [390, 820]) {
    await run("gallery-" + width, async page => {
      await page.goto("/");
      const track = page.locator(".demo-track");
      await track.scrollIntoViewIfNeeded();
      const next = page.locator(".demo-navigation button").last();
      await next.tap();
      await page.waitForFunction(() => document.querySelector(".demo-track").scrollLeft > 0);
      if (width === 390) await next.tap();
      await page.waitForFunction(() => {
        const el = document.querySelector(".demo-track");
        return Math.abs(el.scrollWidth - el.scrollLeft - el.clientWidth) < 2;
      });
      await next.tap();
      await page.waitForFunction(() => document.querySelector(".demo-track").scrollLeft === 0);
      await page.locator(".demo-poster").first().focus();
      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("Enter");
      await page.waitForURL(url => url.searchParams.get("demo") === "gravity");
      await page.waitForSelector('.film-option[aria-current="true"][href*="gravity"]');
      await page.locator(".film-option").nth(1).tap();
      await page.waitForSelector('.film-option[aria-current="true"][href*="dustlight"]');
    }, width);
  }

  await run("docs-drawer", async page => {
    await page.goto("/docs/README");
    await page.tap(".drawer-open-btn");
    await page.waitForSelector(".docs-sidebar-host:modal");
    await page.keyboard.press("/");
    assert.equal(await page.locator("#search-dialog").isVisible(), false);
    await page.keyboard.press("Escape");
    await page.waitForSelector(".docs-sidebar-host", { state: "hidden" });
    await page.tap(".drawer-open-btn");
    const sheet = page.locator("dialog .docs-drawer-sheet");
    const touch = { pointerId: 1, pointerType: "touch", isPrimary: true, clientX: 260, clientY: 180 };
    await sheet.dispatchEvent("pointerdown", touch);
    await sheet.dispatchEvent("pointermove", { ...touch, clientY: 50 });
    await sheet.dispatchEvent("pointerup", { ...touch, clientY: 50 });
    assert.ok(await sheet.isVisible());
    await sheet.dispatchEvent("pointerdown", touch);
    await sheet.dispatchEvent("pointermove", { ...touch, clientX: 70 });
    await sheet.dispatchEvent("pointerup", { ...touch, clientX: 70 });
    await page.waitForSelector(".docs-sidebar-host", { state: "hidden" });
    await page.tap(".drawer-open-btn");
    await page.touchscreen.tap(374, 356);
    await page.waitForSelector(".docs-sidebar-host", { state: "hidden" });
    await page.tap(".drawer-open-btn");
    await page.tap('.docs-nav-link[href$="/minimal-example"]');
    await page.waitForURL(url => url.pathname.endsWith("/minimal-example"));
    await page.waitForSelector(".docs-prose h1");
    assert.equal(await page.locator(".docs-sidebar-host").isVisible(), false);
  }, 390);

  await run("docs-navigation", async page => {
    const path = "/en/docs/guides/world-lights";
    await page.route("**/docs-data/en/guides/world-lights.json", route => route.fulfill({ status: 503 }), { times: 1 });
    await page.goto(path);
    await page.click(".docs-error button");
    await page.click(".outline-trigger");
    await page.locator(".docs-toc-nav a").nth(1).click();
    await page.waitForFunction(() => document.activeElement.id === "when-masks-exceed-buffer-capacity");
    const top = await page.locator("#when-masks-exceed-buffer-capacity").evaluate(node => node.getBoundingClientRect().top);
    assert.ok(top >= 112 && top < 170, "Anchor overlaps the toolbar or is misplaced");
    await page.locator(".docs-pager-card.next").scrollIntoViewIfNeeded();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
    const y = await page.evaluate(() => scrollY);
    const title = await page.textContent(".docs-prose h1");
    await page.click(".docs-pager-card.next");
    await page.waitForURL(url => url.pathname !== path);
    await page.waitForFunction(previous => {
      const h1 = document.querySelector(".docs-prose h1");
      return h1 && h1.textContent !== previous;
    }, title);
    await page.goBack();
    await page.waitForFunction(expected => Math.abs(scrollY - expected) < 5, y);
  }, 820);

  await run("moved-document", async page => {
    const hash = "#maven-publication-entry-points-and-artifacts";
    await page.goto("/en/docs/reference/library-packaging?ref=test" + hash);
    await page.waitForURL(url => url.pathname === "/en/docs/getting-started/library-packaging" &&
      url.search === "?ref=test" && url.hash === hash);
    await page.waitForSelector(hash + ":focus");
  });

  await run("article-to-javadoc", async page => {
    const guide = "/en/docs/guides/testkit";
    await page.goto(guide);
    const typeLink = page.locator('.docs-prose a[href$=".TestPlayer"]').first();
    await typeLink.evaluate(link => link.scrollIntoView({ block: "center" }));
    const before = await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve(scrollY))));
    await typeLink.click();
    await page.waitForURL(url => url.pathname === "/en/docs/reference/README" &&
      url.searchParams.get("type")?.endsWith(".TestPlayer"));
    await page.waitForSelector(".api-content h1");
    assert.equal(await page.textContent(".api-content h1"), "TestPlayer");
    await page.goBack();
    await page.waitForSelector(".docs-prose h1");
    await page.waitForFunction(y => Math.abs(scrollY - y) < 6, before);
  }, 820);

  await run("javadoc", async page => {
    await page.goto("/docs/reference/README");
    await page.locator(".api-summary .api-pages button").last().click();
    await page.waitForURL(url => url.searchParams.get("page") === "2");
    await page.selectOption('[name="module"]', "modelling");
    await page.selectOption('[name="pkg"]', "cn.kycraft.lattice.rendering.effect.builtin.light");
    await page.fill('[name="q"]', "unusedzzzz");
    await page.waitForSelector(".api-message");
    const input = page.locator('[name="q"]');
    await input.fill("");
    await input.pressSequentially("WorldLights#spawn");
    await page.waitForURL(url => url.searchParams.get("q") === "WorldLights#spawn");
    assert.equal(await input.inputValue(), "WorldLights#spawn");
    await page.locator('.api-row[href$="#member-spawn"]').click();
    await page.waitForFunction(() => document.activeElement.id === "member-spawn");
    const y = await page.locator("#member-spawn").evaluate(el => el.getBoundingClientRect().top);
    assert.ok(y >= 64 && y < 120, "Javadoc anchor misplaced");
    await page.click('.docs-toc-nav a[href$="#member-ready"]');
    await page.waitForSelector("#member-ready:focus");
    await page.setViewportSize({ width: 1440, height: 1280 });
    const outline = page.locator(".docs-toc-nav a");
    await outline.last().click();
    await page.waitForSelector('.docs-toc-nav a:last-child[aria-current="location"]');
    await outline.nth(-2).click();
    await page.waitForSelector('.docs-toc-nav a:nth-last-child(2)[aria-current="location"]');
    await page.click(".back-to-top");
    await page.waitForFunction(() => scrollY === 0);
    await page.click(".api-path a");
    await page.waitForSelector(".api-row");
    assert.equal(await page.inputValue('[name="q"]'), "WorldLights#spawn");
  });

  await run("motion", async page => {
    await page.goto("/");
    await page.waitForSelector(".reel-toggle");
    await page.evaluate(() => {
      window.animationNames = [];
      document.addEventListener("animationstart", event => window.animationNames.push(event.animationName));
    });
    await page.locator(".demo-gallery").evaluate(node => node.scrollIntoView());
    await page.waitForFunction(() => window.animationNames.includes("section-enter"));
    const tabs = page.locator(".home-code .code-tablist");
    await tabs.evaluate(el => el.scrollIntoView());
    await tabs.getByRole("tab").first().focus();
    const position = await page.evaluate(() => scrollY);
    // Both commands in the same task force a return to the original tab before paint.
    await page.evaluate(() => {
      for (const key of ["End", "Home"]) {
        document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      }
    });
    assert.equal(await page.evaluate(() => new URLSearchParams(location.search).get("example")), null);
    for (const key of ["End", "Home", "ArrowRight", "End"]) await page.keyboard.press(key);
    await page.waitForSelector('.home-code .code-tab:last-child[aria-selected="true"]');
    await page.waitForFunction(() => {
      const list = document.querySelector(".home-code .code-tablist");
      const tab = list.lastElementChild;
      const marker = new DOMMatrix(getComputedStyle(list, "::before").transform);
      return Math.abs(marker.a - tab.offsetWidth) < .1 && Math.abs(marker.e - tab.offsetLeft) < .1;
    });
    assert.ok(await tabs.locator(':focus[aria-selected="true"]:last-child').isVisible());
    assert.ok(Math.abs(await page.evaluate(() => scrollY) - position) < 2, "Switching tabs moved the page");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => !document.querySelector("[data-revealed]"));
    await page.click('.site-menu a[href="/modules"]');
    await page.waitForSelector(".modules-page");
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.click('.site-menu a[href="/docs/README"]');
    await page.waitForSelector(".docs-index");
    await page.waitForFunction(() => {
      const menu = document.querySelector(".site-menu");
      const link = menu.querySelector("[aria-current]");
      const marker = new DOMMatrix(getComputedStyle(menu, "::before").transform);
      return Math.abs(marker.a - link.offsetWidth) < .1 && Math.abs(marker.e - link.offsetLeft) < .1;
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click(".drawer-open-btn");
    await page.click("#docs-drawer-close");
    await page.waitForSelector("#docs-sidebar-host", { state: "hidden" });
    assert.equal(await page.evaluate(() => document.activeElement.id), "docs-drawer-open");
  }, 1440, "no-preference");

  if (engine !== "chromium") return;
  await run("reel", async page => {
    await page.goto("/");
    await page.waitForFunction(() => document.querySelector("video")?.currentTime > 0);
    await page.locator(".reel-chapter").last().click();
    await page.waitForFunction(() => document.querySelector("video").currentTime > 7.8);
    await page.evaluate(() => scrollTo(0, innerHeight * 2));
    await page.waitForFunction(() => document.querySelector("video").paused);
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForFunction(() => !document.querySelector("video").paused);
    await page.click(".reel-toggle");
    await page.waitForFunction(() => document.querySelector("video").paused);
    await page.click(".reel-toggle");
    await page.evaluate(() => {
      const video = document.querySelector("video");
      video.currentTime = video.duration - .2;
    });
    await page.waitForSelector('.reel-toggle[aria-label="重播演示"]');
    await page.click(".reel-toggle");
    await page.waitForFunction(() => !document.querySelector("video").paused && document.querySelector("video").currentTime < 2);
  }, 1440, "no-preference");

  await run("reduced-motion-and-playback", async page => {
    await page.goto("/");
    await page.waitForSelector(".reel-toggle");
    assert.equal(await page.locator("video").evaluate(el => el.paused), true);
    assert.equal(await page.locator("#hero-heading img").evaluate(el => new URL(el.currentSrc).pathname), "/lattice.svg");
    await page.click(".reel-link");
    await page.route("**/nebula-warp.mp4", route => route.fulfill({ status: 500 }), { times: 1 });
    await page.click(".film-play");
    await page.click(".film-error button");
    await page.waitForFunction(() => document.querySelector("video").currentTime > 0);
  }, 390);
}
