#!/usr/bin/env node
/**
 * Submit BOHOL public URLs to Microsoft Bing / IndexNow (`https://api.indexnow.org/indexnow`).
 * Usage:
 *   node scripts/submit-indexnow.mjs                    # reads live https://www.boholvending.com/sitemap.xml
 *   node scripts/submit-indexnow.mjs --from-local       # reads local http://127.0.0.1:3000/sitemap.xml
 *   node scripts/submit-indexnow.mjs https://www.boholvending.com/insights/...
 */

const HOST = "www.boholvending.com";
const KEY = "f32bfb75b20d29e81399a4b3739cb23e";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = "https://api.indexnow.org/indexnow";

async function readSitemapUrls(sitemapUrl) {
  const res = await fetch(sitemapUrl, {
    headers: { "User-Agent": "BOHOL-IndexNow-Submitter/1.0" },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch sitemap ${sitemapUrl}: HTTP ${res.status}`);
  }
  const xml = await res.text();
  const matches = [...xml.matchAll(/<loc>(https:\/\/www\.boholvending\.com[^<]*)<\/loc>/g)];
  return Array.from(new Set(matches.map((m) => m[1].trim())));
}

async function main() {
  const args = process.argv.slice(2);
  let urlList = [];

  if (args.includes("--from-local")) {
    urlList = await readSitemapUrls("http://127.0.0.1:3000/sitemap.xml");
  } else {
    const explicitUrls = args.filter((a) => a.startsWith(`https://${HOST}/`) || a === `https://${HOST}`);
    if (explicitUrls.length > 0) {
      urlList = Array.from(new Set(explicitUrls));
    } else {
      urlList = await readSitemapUrls(`https://${HOST}/sitemap.xml`);
    }
  }

  if (urlList.length === 0) {
    console.error("IndexNow: no valid URLs found to submit.");
    process.exit(1);
  }

  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  };

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });

  const body = (await response.text()).trim();
  console.log(
    `IndexNow submitted ${urlList.length} URL(s) -> HTTP ${response.status}${body ? ` (${body})` : ""}`
  );

  if (response.status !== 200 && response.status !== 202) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("IndexNow submission error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
