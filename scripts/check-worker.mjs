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
assert.ok(html.includes('<link rel="canonical" href="https://salma-jobs.idhemzirah.workers.dev/">'), "homepage should declare a canonical URL");
assert.ok(html.includes('<meta name="robots" content="index,follow'), "homepage should allow indexing");
assert.ok(html.includes('"@type":"WebSite"') && html.includes('"name":"Salma Jobs"'), "homepage should include Salma Jobs structured data");
const jsonLdMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
assert.ok(jsonLdMatch, "structured data script should exist");
const structuredData = JSON.parse(jsonLdMatch[1]);
assert.equal(structuredData.name, "Salma Jobs", "structured data should identify the site");


// SEO landing pages must be independently crawlable, canonical and useful.
for (const [path, heading, canonical] of [
  ["/cv-maker/", "Free CV Maker and Resume Builder", "https://salma-jobs.idhemzirah.workers.dev/cv-maker/"],
  ["/pdf-converter/", "Free PDF and Document Converter", "https://salma-jobs.idhemzirah.workers.dev/pdf-converter/"],
  ["/cost-of-living/", "Cost of Living Calculator: Compare Two Cities", "https://salma-jobs.idhemzirah.workers.dev/cost-of-living/"],
  ["/converters/", "Free Currency and Unit Converters", "https://salma-jobs.idhemzirah.workers.dev/converters/"]
]) {
  const response = await worker.fetch(request(path), { SUPABASE_ANON_KEY: "ci-placeholder" });
  assert.equal(response.status, 200, path + " should render");
  const page = await response.text();
  assert.ok(page.includes("<h1>" + heading + "</h1>"), path + " should contain its own visible heading");
  assert.ok(page.includes('<link rel="canonical" href="' + canonical + '">'), path + " should declare its own canonical URL");
  assert.ok(page.includes('name="description"'), path + " should include a description");
  assert.ok(page.includes('"@type":"WebPage"'), path + " should include WebPage structured data");
  assert.ok(!page.includes('name="robots" content="noindex'), path + " should be indexable");
}
assert.ok(html.includes('href="/cv-maker/"') && html.includes('href="/pdf-converter/"') && html.includes('href="/cost-of-living/"') && html.includes('href="/converters/"'), "homepage should link to all SEO landing pages");
assert.ok(html.includes("function jobDetailUrl(job)") && html.includes("jobDetailUrl(j)"), "job cards should link to independent job detail URLs");
assert.ok(html.includes('requestedTool=new URLSearchParams(location.search).get("tool")'), "converter landing page deep links should select the requested tool tab");

// Mock the public Supabase read path to validate dynamic job pages and sitemap without touching live data.
const mockJob = {
  id: "123e4567-e89b-12d3-a456-426614174000",
  title: { en: "Customer Service Representative", fr: "Conseiller clientèle", ar: "ممثل خدمة العملاء" },
  description: { en: "Help customers by phone and email.\n\nCommunicate clearly and resolve service questions.", fr: "Aider les clients.", ar: "مساعدة العملاء." },
  employer_name: "Example Employer",
  location: "Casablanca",
  country: "Morocco",
  category: "Customer Service",
  employment_type: "full_time",
  work_mode: "onsite",
  salary_text: null,
  application_email: "apply@example.com",
  created_at: "2026-12-01T10:00:00.000Z",
  updated_at: "2026-12-02T10:00:00.000Z",
  expires_at: null,
  status: "published"
};
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  assert.ok(url.pathname === "/rest/v1/jobs", "SEO reads should use the existing jobs table only");
  if (url.searchParams.get("id") === "eq.aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa") {
    return new Response("[]", { status: 200, headers: { "content-type": "application/json" } });
  }
  return new Response(JSON.stringify([mockJob]), { status: 200, headers: { "content-type": "application/json" } });
};
try {
  const sitemapResponse = await worker.fetch(request("/sitemap.xml"), { SUPABASE_ANON_KEY: "ci-placeholder" });
  assert.equal(sitemapResponse.status, 200, "dynamic sitemap should render");
  assert.match(sitemapResponse.headers.get("content-type") || "", /application\/xml/, "sitemap should be XML");
  const dynamicSitemap = await sitemapResponse.text();
  assert.ok(dynamicSitemap.includes("<loc>https://salma-jobs.idhemzirah.workers.dev/</loc>"), "sitemap should contain the canonical homepage");
  assert.ok(dynamicSitemap.includes("https://salma-jobs.idhemzirah.workers.dev/cv-maker/"), "sitemap should include CV page");
  assert.ok(dynamicSitemap.includes("https://salma-jobs.idhemzirah.workers.dev/pdf-converter/"), "sitemap should include PDF page");
  assert.ok(dynamicSitemap.includes("https://salma-jobs.idhemzirah.workers.dev/jobs/customer-service-representative-123e4567-e89b-12d3-a456-426614174000/"), "sitemap should include a published job detail URL");

  const detailPath = "/jobs/customer-service-representative-123e4567-e89b-12d3-a456-426614174000/";
  const detailResponse = await worker.fetch(request(detailPath), { SUPABASE_ANON_KEY: "ci-placeholder" });
  assert.equal(detailResponse.status, 200, "published job detail should render");
  const detail = await detailResponse.text();
  assert.ok(detail.includes("<h1>Customer Service Representative</h1>"), "job page should contain the real job title");
  assert.equal((detail.match(/class="job-page-ad-slot job-page-ad-(?:top|bottom)"/g) || []).length, 2, "every job detail page should contain exactly two ad slots");
  assert.ok(detail.includes('job-page-ad-top') && detail.includes('job-page-ad-bottom'), "job detail page should place one ad above and one below the content");
  assert.ok(detail.includes("442c0b2361fe66ad4996cc97f31dec5c") && detail.includes("b037ad164ebe34a328d915ae39b9bea0"), "job detail ads should use the current Adsterra mobile and desktop units");
  assert.ok(detail.includes("data-cfasync") && detail.includes("window.atOptions"), "job detail ads should use the current Adsterra anti-adblock-compatible loader");

  assert.ok(detail.includes("Help customers by phone and email."), "job page should contain the job description");
  assert.ok(detail.includes('<link rel="canonical" href="https://salma-jobs.idhemzirah.workers.dev' + detailPath + '">'), "job page should have a canonical URL");
  const jobLdMatch = detail.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(jobLdMatch, "eligible job should include JobPosting structured data");
  const jobLd = JSON.parse(jobLdMatch[1]);
  assert.equal(jobLd["@type"], "JobPosting", "job structured data should use JobPosting");
  assert.equal(jobLd.title, mockJob.title.en, "JobPosting title should match visible title");
  assert.equal(jobLd.hiringOrganization.name, mockJob.employer_name, "JobPosting employer should match visible employer");

  const missingResponse = await worker.fetch(request("/jobs/missing-aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/"), { SUPABASE_ANON_KEY: "ci-placeholder" });
  assert.equal(missingResponse.status, 404, "missing or unpublished jobs should return 404");
  assert.match(await missingResponse.text(), /noindex,follow/, "missing job page should not be indexed");
} finally {
  globalThis.fetch = originalFetch;
}
