import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../worker.js", import.meta.url), "utf8");
const moduleUrl = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const { default: worker } = await import(moduleUrl);

const request = (path) => new Request("https://salma-jobs-ci.invalid" + path);
const pageResponse = await worker.fetch(request("/"), { SUPABASE_ANON_KEY: "ci-placeholder" });
assert.equal(pageResponse.status, 200, "homepage should render");
const html = await pageResponse.text();

const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const inlineScripts = scripts.filter(([, attrs, code]) => !/\bsrc\s*=/.test(attrs) && !/application\/ld\+json/i.test(attrs) && code.trim());
assert.ok(inlineScripts.length > 0, "inline application scripts should exist");
for (const [, attrs, code] of inlineScripts) {
  try {
    new Function(code);
  } catch (error) {
    throw new Error("Inline script failed syntax validation (" + attrs + "): " + error.message);
  }
}

const mainScript = inlineScripts.find(([, attrs, code]) => code.includes('installButton.addEventListener("click"'))?.[2] ?? "";
assert.ok(html.includes('id="installBtn"'), "Install button must exist");
assert.ok(mainScript.includes('window.addEventListener("beforeinstallprompt"'), "PWA install prompt listener must exist");
assert.ok(mainScript.includes('installButton.addEventListener("click"'), "Install button click handler must exist");
assert.ok(mainScript.includes('window.addEventListener("appinstalled"'), "PWA installed listener must exist");
assert.ok(html.includes('data-cv-style="standard"') && html.includes('data-cv-style="ats"'), "Standard and ATS CV choices must exist");
assert.ok(html.includes('id="addExperience"'), "CV experience add control must exist");
assert.ok(html.includes('data-converter-tab="currency"') && html.includes('data-converter-tab="units"') && html.includes('data-converter-tab="files"'), "Currency, units and PDF tabs must exist");
assert.ok(html.includes('id="convertPdfOut"') && html.includes('id="convertToPdf"'), "PDF conversion controls must exist");
assert.ok(html.includes('data-lang="en"') && html.includes('data-lang="fr"') && html.includes('data-lang="ar"'), "EN/FR/AR language controls must exist");
assert.ok(mainScript.includes('if(!$("offerGrossA")'), "salary comparison guard must remain");
assert.ok(mainScript.includes('data-job-share'), "job share handler markup must remain");

const manifestResponse = await worker.fetch(request("/manifest.webmanifest"), { SUPABASE_ANON_KEY: "ci-placeholder" });
assert.equal(manifestResponse.status, 200, "PWA manifest should be served");
const manifest = await manifestResponse.json();
assert.ok(manifest.icons.some((icon) => icon.src === "/icon.svg" && icon.sizes === "any" && icon.type === "image/svg+xml"), "Scalable SVG app icon must be declared");
const svgResponse = await worker.fetch(request("/icon.svg"), { SUPABASE_ANON_KEY: "ci-placeholder" });
assert.equal(svgResponse.status, 200, "SVG app icon should be served");
const svgText = await svgResponse.text();
assert.ok(svgText.includes("<svg") && svgText.includes("Salma Jobs") && !svgText.includes(">S</text>"), "SVG should contain the Salma Jobs logo, not a letter placeholder");
assert.ok(manifest.icons.some((icon) => icon.sizes === "192x192" && icon.type === "image/png"), "192px PNG icon must be declared");
assert.ok(manifest.icons.some((icon) => icon.sizes === "512x512" && icon.type === "image/png"), "512px PNG icon must be declared");

for (const [path, expectedSize] of [["/icon-192.png", 192], ["/icon-512.png", 512]]) {
  const iconResponse = await worker.fetch(request(path), { SUPABASE_ANON_KEY: "ci-placeholder" });
  assert.equal(iconResponse.status, 200, path + " should be served");
  assert.equal(iconResponse.headers.get("content-type"), "image/png", path + " should be PNG");
  const bytes = new Uint8Array(await iconResponse.arrayBuffer());
  assert.deepEqual([...bytes.slice(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], path + " should have a PNG signature");
  assert.equal(new DataView(bytes.buffer).getUint32(16), expectedSize, path + " should have the expected width");
  assert.equal(new DataView(bytes.buffer).getUint32(20), expectedSize, path + " should have the expected height");
}

console.log("Salma Jobs CI checks passed: inline JavaScript, CV, conversions, languages, install handler, manifest and icons.");

const robotsResponse = await worker.fetch(request("/robots.txt"), { SUPABASE_ANON_KEY: "ci-placeholder" });
assert.equal(robotsResponse.status, 200, "robots.txt should be served");
const robots = await robotsResponse.text();
assert.ok(robots.includes("Sitemap: https://salma-jobs.idhemzirah.workers.dev/sitemap.xml"), "robots.txt should point to the sitemap");
assert.ok(robots.includes("\nAllow: /"), "robots.txt should contain a crawl allow rule");
const sitemapResponse = await worker.fetch(request("/sitemap.xml"), { SUPABASE_ANON_KEY: "ci-placeholder" });
assert.equal(sitemapResponse.status, 200, "sitemap.xml should be served");
const sitemap = await sitemapResponse.text();
assert.ok(sitemap.includes("<loc>https://salma-jobs.idhemzirah.workers.dev/</loc>"), "sitemap should contain the canonical homepage");
assert.ok(html.includes('<link rel="canonical" href="https://salma-jobs.idhemzirah.workers.dev/">'), "homepage should declare a canonical URL");
assert.ok(html.includes('<meta name="robots" content="index,follow'), "homepage should allow indexing");
assert.ok(html.includes('"@type":"WebSite"') && html.includes('"name":"Salma Jobs"'), "homepage should include Salma Jobs structured data");
const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
assert.ok(jsonLdMatch, "structured data script should exist");
const structuredData = JSON.parse(jsonLdMatch[1]);
assert.equal(structuredData.name, "Salma Jobs", "structured data should identify the site");
