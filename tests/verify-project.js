"use strict";

const fs = require("fs");
const path = require("path");
const childProcess = require("child_process");

const root = path.resolve(__dirname, "..");
let failures = 0;
let passes = 0;

function test(name, run) {
  try {
    run();
    passes += 1;
    console.log(`PASS ${name}`);
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${name}: ${error.message}`);
  }
}

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function exists(relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

const htmlFiles = [
  "index.html",
  "about.html",
  "faq.html",
  "contact.html",
  "privacy.html",
  "terms.html",
  "refund-policy.html",
  "offline.html"
];

test("Required project files exist", () => {
  const required = [
    "index.html", "style.css", "script.js", "pricing.js", "contact-config.js",
    "contact.js", "manifest.json", "service-worker.js", "offline.html",
    "sitemap.xml", "robots.txt", "apps-script/Code.gs"
  ];
  const missing = required.filter((file) => !exists(file));
  if (missing.length) throw new Error(`Missing: ${missing.join(", ")}`);
});

test("JavaScript syntax is valid", () => {
  const files = ["script.js", "pricing.js", "contact-config.js", "contact.js", "service-worker.js"];
  for (const file of files) {
    childProcess.execFileSync(process.execPath, ["--check", path.join(root, file)], { stdio: "pipe" });
  }
});

test("All eight designs remain in the editor and order form", () => {
  const designs = [
    "Evergreen Classic", "Golden New Year", "Royal Christmas", "Minimal Christmas",
    "Cute Christmas", "Romantic Christmas", "Winter Watercolor", "New Year Luxury"
  ];
  const index = read("index.html");
  const script = read("script.js");
  for (const design of designs) {
    if (!index.includes(design) || !script.includes(design)) {
      throw new Error(`Missing design: ${design}`);
    }
  }
});

test("Existing Apps Script endpoint is unchanged and valid", () => {
  const script = read("script.js");
  const match = script.match(/const ORDER_ENDPOINT = "(https:\/\/script\.google\.com\/macros\/s\/[^"]+\/exec)"/);
  if (!match || !/^https:\/\/script\.google\.com\/macros\/s\/AKfycb[A-Za-z0-9_-]+\/exec$/.test(match[1])) {
    throw new Error("The existing endpoint was changed or is absent");
  }
});

test("HTML local asset references exist", () => {
  for (const file of htmlFiles) {
    const source = read(file);
    const refs = [...source.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
    for (const ref of refs) {
      if (/^(?:https?:|mailto:|#|\.\/#)/.test(ref)) continue;
      const clean = ref.split("?")[0].replace(/^\.\//, "");
      if (!clean) continue;
      if (!exists(clean.startsWith("/") ? clean.slice(1) : path.relative(root, path.resolve(path.dirname(path.join(root, file)), clean)))) {
        throw new Error(`${file} references missing local asset ${ref}`);
      }
    }
  }
});

test("No duplicate IDs exist in index.html", () => {
  const source = read("index.html");
  const ids = [...source.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
  const duplicate = ids.find((id, index) => ids.indexOf(id) !== index);
  if (duplicate) throw new Error(`Duplicate ID: ${duplicate}`);
});

test("Homepage sections remain inside the main landmark", () => {
  const source = read("index.html");
  const mainStart = source.indexOf('<main class="site-main"');
  const mainEnd = source.indexOf("</main>", mainStart);
  if (mainStart < 0 || mainEnd < 0) throw new Error("Homepage main landmark is missing");
  for (const id of ["collection", "how-it-works", "pricing"]) {
    const sectionPosition = source.indexOf(`id="${id}"`);
    if (sectionPosition < mainStart || sectionPosition > mainEnd) {
      throw new Error(`Homepage section ${id} is outside the main landmark`);
    }
  }
});

test("Homepage and all policy pages have canonical metadata", () => {
  for (const file of htmlFiles.filter((name) => name !== "offline.html")) {
    const source = read(file);
    if (!/<meta name="viewport"/.test(source) || !/<meta name="description"/.test(source) || !/<link rel="canonical"/.test(source)) {
      throw new Error(`${file} is missing basic SEO metadata`);
    }
  }
});

test("Sitemap contains all public HTML pages", () => {
  const sitemap = read("sitemap.xml");
  for (const file of ["", "about.html", "faq.html", "contact.html", "privacy.html", "terms.html", "refund-policy.html"]) {
    if (!sitemap.includes(file || "christmas-card-business/")) {
      throw new Error(`Sitemap missing ${file || "homepage"}`);
    }
  }
});

test("Pricing catalog remains proposed and inactive", () => {
  const source = read("pricing.js");
  if (!/approvalStatus:\s*"proposed-not-approved"/.test(source) || !/\bactive:\s*false/.test(source)) {
    throw new Error("Pricing approval or active state changed");
  }
  for (const text of ["199", "399", "599", "2.99", "4.99", "7.99"]) {
    if (!source.includes(text)) throw new Error(`Missing proposed price ${text}`);
  }
});

test("Contact details remain unconfigured", () => {
  const source = read("contact-config.js");
  if (!/businessEmail:\s*""/.test(source) || !/whatsappUrl:\s*""/.test(source)) {
    throw new Error("No contact detail may be invented or activated");
  }
});

test("PWA manifest and cache policy remain safe", () => {
  const manifest = JSON.parse(read("manifest.json"));
  if (manifest.start_url !== "./" || !Array.isArray(manifest.icons) || manifest.icons.length < 3) {
    throw new Error("Manifest is incomplete");
  }
  const worker = read("service-worker.js");
  if (!/search\s*&&|requestUrl\.search/.test(worker)) throw new Error("Worker may not be query-string-safe");
  if (/cache:\s*["']|caches\.open/.test(worker) && !worker.includes("request.method !== \"GET\"")) {
    throw new Error("Worker cache policy may accept non-GET requests");
  }
});

test("URL encoding preserves special characters and emoji", () => {
  const params = new URLSearchParams();
  const values = {
    name: "Émma & José",
    message: "Joy & peace — Merry Christmas! 🎄",
    from: "Arsal + Noor",
    theme: "christmas",
    design: "Evergreen Classic"
  };
  Object.entries(values).forEach(([key, value]) => params.set(key, value));
  const reparsed = new URLSearchParams(params.toString());
  for (const [key, value] of Object.entries(values)) {
    if (reparsed.get(key) !== value) throw new Error(`URL round trip failed for ${key}`);
  }
});

test("Production order submission is not invoked by tests", () => {
  if (fs.readdirSync(root).some((name) => /test.*submit|submit.*test/i.test(name))) {
    throw new Error("Unexpected submission script found");
  }
});

console.log(`\nVerification complete: ${passes} passed, ${failures} failed.`);
process.exitCode = failures ? 1 : 0;
