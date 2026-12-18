import { NextResponse } from "next/server";
import { getAllProducts, getNews } from "@/lib/keystatic-content";
import { siteUrl } from "@/lib/seo";

export const revalidate = 3600;

export async function GET() {
  const [products, news] = await Promise.all([getAllProducts(), getNews()]);

  const sections: string[] = [
    "# BOHOL Vending — Complete Machine-Readable Knowledge Base",
    "",
    `> Source-direct intelligent vending machine manufacturer in Panyu, Guangzhou, China. Official website: ${siteUrl}`,
    "",
    "## 1. Manufacturer Entity Profile",
    "- Brand: BOHOL",
    "- Location: Panyu, Guangzhou, Guangdong, China",
    "- Experience: 8 years of vending R&D and manufacturing (as of 2026)",
    "- Facility: 20,000 square metre manufacturing campus",
    "- Quality Testing: 72-hour continuous aging tests; ISO 9001, CE, RoHS references",
    "- Global Reach: 30+ countries served across North America, Europe, UK, Australia, Middle East, and Southeast Asia",
    "- Contact: sales@boholvending.com | https://www.boholvending.com/contact",
    "",
    "## 2. Vending Machine Catalog & Technical Specifications",
    "",
  ];

  for (const product of products) {
    const base = product.routeType === "standalone-product" ? "products" : "vending-machines";
    const url = `${siteUrl}/${base}/${product.slug}`;
    sections.push(`### ${product.name}`);
    sections.push(`- URL: ${url}`);
    sections.push(`- Category: ${product.category}`);
    sections.push(`- Summary: ${product.summary}`);
    if (product.minimumOrderQuantity) {
      sections.push(`- Minimum Order Quantity (MOQ): ${product.minimumOrderQuantity} unit(s)`);
    }
    if (product.leadTime) {
      sections.push(`- Lead Time: ${product.leadTime}`);
    }
    if (product.marketRegions?.length) {
      sections.push(`- Target Markets: ${product.marketRegions.join(", ")}`);
    }
    if (product.paymentOptions?.length) {
      sections.push(`- Payment Integration Options: ${product.paymentOptions.join(", ")}`);
    }
    if (product.features?.length) {
      sections.push(`- Key Features: ${product.features.join("; ")}`);
    }
    if (product.specifications?.length) {
      sections.push("- Specifications:");
      for (const spec of product.specifications) {
        sections.push(`  - ${spec.key}: ${spec.value}`);
      }
    }
    if (product.productAttributes?.length) {
      sections.push("- Attributes:");
      for (const attr of product.productAttributes) {
        sections.push(`  - ${attr.name}: ${attr.value}`);
      }
    }
    if (product.faq?.length) {
      sections.push("- FAQs:");
      for (const item of product.faq.slice(0, 4)) {
        sections.push(`  - Q: ${item.question}`);
        sections.push(`    A: ${item.answer}`);
      }
    }
    sections.push("");
  }

  sections.push("## 3. Procurement Guides & GEO Answer Summaries");
  sections.push("");

  for (const article of news) {
    const url = `${siteUrl}/insights/${article.slug}`;
    sections.push(`### ${article.title}`);
    sections.push(`- URL: ${url}`);
    sections.push(`- Published: ${article.publishedAt}`);
    if (article.geoSummary) {
      sections.push(`- Quick Answer: ${article.geoSummary}`);
    } else if (article.excerpt) {
      sections.push(`- Summary: ${article.excerpt}`);
    }
    if (article.authoritySources?.length) {
      sections.push(
        `- Authoritative References: ${article.authoritySources.map((s) => `${s.label} (${s.url})`).join("; ")}`
      );
    }
    if (article.faq?.length) {
      sections.push("- Key FAQs:");
      for (const item of article.faq.slice(0, 3)) {
        sections.push(`  - Q: ${item.question}`);
        sections.push(`    A: ${item.answer}`);
      }
    }
    sections.push("");
  }

  return new NextResponse(sections.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
