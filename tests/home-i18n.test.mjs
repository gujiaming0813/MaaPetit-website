import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { HOME_COPY } from "../src/home-copy.mjs";

const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const script = read("src/home-language.js");

function openHome(language, saved, path = "/") {
  let result = path;
  runInNewContext(script, {
    URL,
    location: { href: "https://maapetit.com" + path, replace: (url) => { result = url; } },
    history: { replaceState: (_, __, url) => { result = url.pathname + url.search + url.hash; } },
    navigator: { languages: language ? [language] : [] },
    localStorage: { getItem: (key) => key === "maapetit-lang" ? saved : null },
  });
  return result;
}

test("首页尊重显式中文链接、手动偏好和浏览器首选语言", () => {
  assert.equal(openHome("zh-TW"), "/");
  assert.equal(openHome(undefined), "/");
  assert.equal(openHome("fr-FR", undefined, "/?from=docs#features"), "/en/?from=docs#features");
  assert.equal(openHome("zh-CN", "en"), "/en/");
  assert.equal(openHome("en-US", "zh"), "/");
  assert.equal(openHome("en-US", "en", "/?lang=zh"), "/?lang=zh");
});

test("中英文首页使用同一套文案键，切换链接指向另一语言的首页", () => {
  assert.deepEqual(Object.keys(HOME_COPY.en).sort(), Object.keys(HOME_COPY["zh-CN"]).sort());
  for (const [lang, dir, target] of [["zh-CN", "", "/en/"], ["en", "en/", "/?lang=zh"]]) {
    const page = read(`dist/${dir}index.html`);
    assert.ok(page.includes(`<html lang="${lang}"`));
    assert.ok(page.includes(`href="${target}" class="lang-switch"`));
    assert.ok(page.includes(HOME_COPY[lang].slogan));
    assert.doesNotMatch(page, /\{\{\w+\}\}/);
    const data = JSON.parse(page.match(/id="home-data">(.+?)<\/script>/s)[1]);
    for (const tab of data.tabs) {
      const path = tab.docHref.split("#")[0];
      assert.ok(path.startsWith(`/${dir}docs/`) || path === (dir ? "/manual/en/" : "/manual/"));
      const other = path.startsWith("/manual/")
        ? (dir ? "/manual/" : "/manual/en/")
        : (dir ? path.slice(3) : "/en" + path);
      assert.ok(read(`dist${path}index.html`).includes(`href="${other}" class="lang-switch"`));
    }
  }
});
