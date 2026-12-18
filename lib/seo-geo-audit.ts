import { getAllProducts, getNews } from "@/lib/keystatic-content";
import { insightArticles } from "@/lib/insight-articles";
import { siteUrl } from "@/lib/seo";

export type AuditIssue = {
  code: string;
  label: string;
  severity: "critical" | "warning" | "info";
};

export type AuditedItem = {
  id: string;
  type: "product" | "article";
  slug: string;
  title: string;
  url: string;
  editHref: string;
  score: number;
  seoTitleLength: number;
  seoDescLength: number;
  hasGeoSummary: boolean;
  faqCount: number;
  sourceCount: number;
  isWebpImage: boolean;
  hasDescriptiveImageName: boolean;
  marketRegions: string[];
  issues: AuditIssue[];
};

export type MarketCoverage = {
  region: string;
  label: string;
  productCount: number;
};

export type SeoGeoAuditReport = {
  generatedAt: string;
  overallScore: number;
  productAvgScore: number;
  articleAvgScore: number;
  totalPublishedItems: number;
  totalProducts: number;
  totalArticles: number;
  llmsTxtUrl: string;
  llmsFullTxtUrl: string;
  sitemapUrl: string;
  robotsUrl: string;
  aiCrawlersAllowed: string[];
  items: AuditedItem[];
  marketCoverage: MarketCoverage[];
  cannibalizationWarnings: { titleA: string; titleB: string; sharedTokens: string[] }[];
};

const MARKET_LABELS: Record<string, string> = {
  global: "Global (全球通用)",
  us: "United States (美国)",
  canada: "Canada (加拿大)",
  europe: "Europe (欧洲)",
  uk: "United Kingdom (英国)",
  australia: "Australia (澳大利亚)",
  "uae-middle-east": "UAE / Middle East (中东)",
  "singapore-sea": "Singapore / SEA (东南亚)",
};

const GENERIC_IMAGE_PATTERN = /(untitled|chatgpt|image\s*\d+|img_\d+|\d{8}_\d+|[\u4e00-\u9fff])/i;

function isDescriptiveWebp(path?: string | null): { isWebp: boolean; isDescriptive: boolean } {
  if (!path) return { isWebp: false, isDescriptive: false };
  const clean = path.split("?")[0].toLowerCase();
  const isWebp = clean.endsWith(".webp");
  const filename = clean.split("/").pop() || "";
  const isDescriptive =
    Boolean(filename) &&
    /^[a-z0-9.-]+$/.test(filename) &&
    !GENERIC_IMAGE_PATTERN.test(filename);
  return { isWebp, isDescriptive };
}

function tokenizeTitle(title: string): string[] {
  const stopWords = new Set(["the", "and", "for", "with", "vending", "machine", "machines", "bohol", "guide", "buyer", "checklist", "to", "of", "in", "a", "an"]);
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));
}

export async function runSeoGeoAudit(): Promise<SeoGeoAuditReport> {
  const [products, news] = await Promise.all([getAllProducts(), getNews()]);
  const items: AuditedItem[] = [];

  for (const p of products) {
    const base = p.routeType === "standalone-product" ? "products" : "vending-machines";
    const url = `${siteUrl}/${base}/${p.slug}`;
    const seoTitle = p.seoTitle || `${p.name} | BOHOL`;
    const seoDesc = p.seoDescription || p.summary || "";
    const faqCount = p.faq?.length || 0;
    const specCount = (p.specifications?.length || 0) + (p.productAttributes?.length || 0);
    const { isWebp, isDescriptive } = isDescriptiveWebp(p.image);
    const issues: AuditIssue[] = [];
    let score = 0;

    // 1. SEO Title (15 pts)
    if (p.seoTitle && p.seoTitle.length >= 25 && p.seoTitle.length <= 68) {
      score += 15;
    } else if (seoTitle.length >= 20) {
      score += 8;
      issues.push({
        code: "seo-title",
        label: p.seoTitle ? `SEO 标题长度 (${p.seoTitle.length} 字符) 建议 30–65` : "未单独填写 SEO 标题（使用默认产品名）",
        severity: "info",
      });
    } else {
      issues.push({ code: "seo-title-missing", label: "缺少有效 SEO 标题", severity: "warning" });
    }

    // 2. Meta Description (15 pts)
    if (seoDesc.length >= 100 && seoDesc.length <= 165) {
      score += 15;
    } else if (seoDesc.length >= 50) {
      score += 8;
      issues.push({
        code: "meta-desc",
        label: `Meta 描述 ${seoDesc.length} 字符（建议 110–160 字符）`,
        severity: "info",
      });
    } else {
      issues.push({ code: "meta-desc-short", label: "Meta 描述过短或缺失", severity: "warning" });
    }

    // 3. GEO Answer-First Summary (15 pts)
    if (p.summary && p.summary.length >= 60) {
      score += 15;
    } else {
      issues.push({ code: "geo-summary", label: "产品摘要过短，不利于 AI 提取首段答案", severity: "warning" });
    }

    // 4. Structured Specs & Attributes for PropertyValue Schema (20 pts)
    if (specCount >= 4) {
      score += 20;
    } else if (specCount > 0) {
      score += 10;
      issues.push({ code: "specs-low", label: `结构化参数仅 ${specCount} 项（建议 ≥ 4 项用于 AI 实体解析）`, severity: "info" });
    } else {
      issues.push({ code: "specs-missing", label: "缺少结构化规格/属性（PropertyValue Schema）", severity: "critical" });
    }

    // 5. FAQ Coverage (15 pts)
    if (faqCount >= 3) {
      score += 15;
    } else if (faqCount > 0) {
      score += 8;
      issues.push({ code: "faq-low", label: `FAQ 仅 ${faqCount} 条（建议 ≥ 3 条）`, severity: "info" });
    } else {
      issues.push({ code: "faq-missing", label: "缺少产品 FAQ（影响 GEO 问答引用）", severity: "warning" });
    }

    // 6. Global Market & Payment Targeting (10 pts)
    const needsPayment = p.routeType !== "standalone-product";
    if ((p.marketRegions?.length || 0) > 0 && (!needsPayment || (p.paymentOptions?.length || 0) > 0)) {
      score += 10;
    } else {
      score += 4;
      issues.push({ code: "geo-market", label: "建议完善目标出海市场与支付适配标签", severity: "info" });
    }

    // 7. WebP & Descriptive Filename (10 pts)
    if (isWebp && isDescriptive) {
      score += 10;
    } else {
      if (!isWebp) issues.push({ code: "img-webp", label: "主图非 WebP 格式", severity: "warning" });
      if (!isDescriptive) issues.push({ code: "img-name", label: "主图文件名需英文小写连字符规范命名", severity: "warning" });
    }

    items.push({
      id: `product:${p.slug}`,
      type: "product",
      slug: p.slug,
      title: p.name,
      url,
      editHref: `/keystatic/collection/products/item/${p.slug}`,
      score: Math.min(100, score),
      seoTitleLength: seoTitle.length,
      seoDescLength: seoDesc.length,
      hasGeoSummary: Boolean(p.summary && p.summary.length >= 60),
      faqCount,
      sourceCount: 0,
      isWebpImage: isWebp,
      hasDescriptiveImageName: isDescriptive,
      marketRegions: [...(p.marketRegions || [])],
      issues,
    });
  }

  for (const a of news) {
    const url = `${siteUrl}/insights/${a.slug}`;
    const seoTitle = a.seoTitle || a.title;
    const seoDesc = a.seoDescription || a.excerpt || "";
    const faqCount = a.faq?.length || 0;
    const sourceCount = a.authoritySources?.length || 0;
    const { isWebp, isDescriptive } = isDescriptiveWebp(a.coverImage);
    const issues: AuditIssue[] = [];
    let score = 0;

    // 1. SEO Title (15 pts)
    if (seoTitle.length >= 25 && seoTitle.length <= 68) {
      score += 15;
    } else {
      score += 8;
      issues.push({ code: "seo-title", label: `SEO 标题 ${seoTitle.length} 字符（建议 30–65）`, severity: "info" });
    }

    // 2. Meta Description (15 pts)
    if (seoDesc.length >= 100 && seoDesc.length <= 165) {
      score += 15;
    } else if (seoDesc.length >= 50) {
      score += 8;
      issues.push({ code: "meta-desc", label: `Meta 描述 ${seoDesc.length} 字符（建议 110–160）`, severity: "info" });
    } else {
      issues.push({ code: "meta-desc-short", label: "Meta 描述过短或缺失", severity: "warning" });
    }

    // 3. GEO Quick Answer Box (25 pts)
    if (a.geoSummary && a.geoSummary.length >= 60) {
      score += 25;
    } else {
      issues.push({ code: "geo-summary-missing", label: "缺少 GEO Quick Answer（AI 首段直接答案框）", severity: "critical" });
    }

    // 4. Authoritative Citations (20 pts)
    if (sourceCount >= 2) {
      score += 20;
    } else if (sourceCount === 1) {
      score += 10;
      issues.push({ code: "sources-low", label: "权威来源仅 1 个（建议 ≥ 2 个官方引用）", severity: "info" });
    } else {
      issues.push({ code: "sources-missing", label: "缺少权威外部引用（E-E-A-T 与 AI 信任度关键）", severity: "critical" });
    }

    // 5. FAQ Coverage (15 pts)
    if (faqCount >= 3) {
      score += 15;
    } else if (faqCount > 0) {
      score += 8;
      issues.push({ code: "faq-low", label: `FAQ 仅 ${faqCount} 条（建议 ≥ 3 条）`, severity: "info" });
    } else {
      issues.push({ code: "faq-missing", label: "缺少文章 FAQ 结构化问答", severity: "warning" });
    }

    // 6. WebP & Alt & Descriptive Filename (10 pts)
    if (isWebp && isDescriptive && a.coverImageAlt) {
      score += 10;
    } else {
      if (!isWebp) issues.push({ code: "img-webp", label: "封面图非 WebP 格式", severity: "warning" });
      if (!isDescriptive) issues.push({ code: "img-name", label: "封面图文件名不规范", severity: "warning" });
      if (!a.coverImageAlt) issues.push({ code: "img-alt", label: "缺少封面图 Alt 描述", severity: "warning" });
    }

    items.push({
      id: `article:${a.slug}`,
      type: "article",
      slug: a.slug,
      title: a.title,
      url,
      editHref: `/keystatic/collection/news/item/${a.slug}`,
      score: Math.min(100, score),
      seoTitleLength: seoTitle.length,
      seoDescLength: seoDesc.length,
      hasGeoSummary: Boolean(a.geoSummary && a.geoSummary.length >= 60),
      faqCount,
      sourceCount,
      isWebpImage: isWebp,
      hasDescriptiveImageName: isDescriptive,
      marketRegions: [],
      issues,
    });
  }

  // Market coverage across products
  const marketCounts = new Map<string, number>();
  for (const key of Object.keys(MARKET_LABELS)) marketCounts.set(key, 0);
  for (const p of products) {
    for (const region of p.marketRegions || []) {
      marketCounts.set(region, (marketCounts.get(region) || 0) + 1);
    }
  }
  const marketCoverage: MarketCoverage[] = Object.entries(MARKET_LABELS).map(([region, label]) => ({
    region,
    label,
    productCount: marketCounts.get(region) || 0,
  }));

  // Cannibalization detection among articles
  const articleTokens = items
    .filter((i) => i.type === "article")
    .map((i) => ({ title: i.title, tokens: tokenizeTitle(i.title) }));
  const cannibalizationWarnings: { titleA: string; titleB: string; sharedTokens: string[] }[] = [];
  for (let i = 0; i < articleTokens.length; i++) {
    for (let j = i + 1; j < articleTokens.length; j++) {
      const shared = articleTokens[i].tokens.filter((t) => articleTokens[j].tokens.includes(t));
      if (shared.length >= 3) {
        cannibalizationWarnings.push({
          titleA: articleTokens[i].title,
          titleB: articleTokens[j].title,
          sharedTokens: shared,
        });
      }
    }
  }

  const productItems = items.filter((i) => i.type === "product");
  const articleItems = items.filter((i) => i.type === "article");
  const avg = (arr: AuditedItem[]) =>
    arr.length ? Math.round(arr.reduce((sum, item) => sum + item.score, 0) / arr.length) : 0;

  return {
    generatedAt: new Date().toISOString(),
    overallScore: avg(items),
    productAvgScore: avg(productItems),
    articleAvgScore: avg(articleItems),
    totalPublishedItems: items.length + insightArticles.filter((a) => !news.some((n) => n.slug === a.slug)).length,
    totalProducts: productItems.length,
    totalArticles: articleItems.length,
    llmsTxtUrl: `${siteUrl}/llms.txt`,
    llmsFullTxtUrl: `${siteUrl}/llms-full.txt`,
    sitemapUrl: `${siteUrl}/sitemap.xml`,
    robotsUrl: `${siteUrl}/robots.txt`,
    aiCrawlersAllowed: [
      "OAI-SearchBot",
      "ChatGPT-User",
      "GPTBot",
      "PerplexityBot",
      "Perplexity-User",
      "ClaudeBot",
      "Claude-SearchBot",
      "Applebot-Extended",
      "Bingbot",
    ],
    items: items.sort((a, b) => a.score - b.score || a.title.localeCompare(b.title)),
    marketCoverage,
    cannibalizationWarnings: cannibalizationWarnings.slice(0, 8),
  };
}
