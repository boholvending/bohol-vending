import { cookies } from "next/headers";
import { adminCookie, validSession } from "@/lib/admin-auth";
import { siteUrl } from "@/lib/seo";

type BotProbeResult = {
  bot: string;
  url: string;
  status: number;
  ok: boolean;
  title: string;
  hasCanonical: boolean;
  hasDescription: boolean;
  jsonLdTypes: string[];
  hasAnswerBox: boolean;
  h1Count: number;
  h2Count: number;
  latencyMs: number;
  error?: string;
};

type InfraCheck = {
  name: string;
  url: string;
  status: number;
  ok: boolean;
  bytes: number;
};

const BOTS = [
  { name: "GPTBot", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)" },
  { name: "PerplexityBot", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)" },
  { name: "ClaudeBot", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +https://www.anthropic.com)" },
  { name: "Googlebot", ua: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" },
];

async function probeUrlAsBot(url: string, botName: string, userAgent: string): Promise<BotProbeResult> {
  const started = Date.now();
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": userAgent, Accept: "text/html,application/xhtml+xml" },
      cache: "no-store",
    });
    const html = await res.text();
    const latencyMs = Date.now() - started;
    const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() || "";
    const hasCanonical = /<link[^>]+rel=["']canonical["']/i.test(html);
    const hasDescription = /<meta[^>]+name=["']description["']/i.test(html);
    const h1Count = (html.match(/<h1[\s>]/gi) || []).length;
    const h2Count = (html.match(/<h2[\s>]/gi) || []).length;
    const hasAnswerBox = /answer-box|Quick answer:/i.test(html);

    const jsonLdTypes: string[] = [];
    const ldMatches = html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
    for (const match of ldMatches) {
      try {
        const parsed = JSON.parse(match[1]) as { "@type"?: string | string[] };
        if (Array.isArray(parsed["@type"])) {
          jsonLdTypes.push(...parsed["@type"]);
        } else if (parsed["@type"]) {
          jsonLdTypes.push(parsed["@type"]);
        }
      } catch {
        // Ignore malformed JSON-LD block during probe
      }
    }

    return {
      bot: botName,
      url,
      status: res.status,
      ok: res.ok,
      title,
      hasCanonical,
      hasDescription,
      jsonLdTypes: Array.from(new Set(jsonLdTypes)),
      hasAnswerBox,
      h1Count,
      h2Count,
      latencyMs,
    };
  } catch (error) {
    return {
      bot: botName,
      url,
      status: 0,
      ok: false,
      title: "",
      hasCanonical: false,
      hasDescription: false,
      jsonLdTypes: [],
      hasAnswerBox: false,
      h1Count: 0,
      h2Count: 0,
      latencyMs: Date.now() - started,
      error: error instanceof Error ? error.message : "Fetch failed",
    };
  }
}

async function checkInfra(name: string, url: string): Promise<InfraCheck> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": "BOHOL-GEO-Probe/1.0" }, cache: "no-store" });
    const text = await res.text();
    return { name, url, status: res.status, ok: res.ok, bytes: Buffer.byteLength(text, "utf8") };
  } catch {
    return { name, url, status: 0, ok: false, bytes: 0 };
  }
}

export async function POST(request: Request) {
  if (!validSession((await cookies()).get(adminCookie)?.value)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { targetPath?: string };
  const cleanPath =
    typeof body.targetPath === "string" && body.targetPath.startsWith("/")
      ? body.targetPath
      : "/vending-machines";
  const targetUrl = `${siteUrl}${cleanPath}`;

  const [botResults, infraChecks] = await Promise.all([
    Promise.all(BOTS.map((b) => probeUrlAsBot(targetUrl, b.name, b.ua))),
    Promise.all([
      checkInfra("robots.txt", `${siteUrl}/robots.txt`),
      checkInfra("sitemap.xml", `${siteUrl}/sitemap.xml`),
      checkInfra("llms.txt", `${siteUrl}/llms.txt`),
      checkInfra("llms-full.txt", `${siteUrl}/llms-full.txt`),
    ]),
  ]);

  return Response.json({
    checkedAt: new Date().toISOString(),
    targetUrl,
    botResults,
    infraChecks,
  });
}
