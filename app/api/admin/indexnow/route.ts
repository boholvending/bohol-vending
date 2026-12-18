import { cookies } from "next/headers";
import { adminCookie, validSession } from "@/lib/admin-auth";
import { siteUrl } from "@/lib/seo";
import { getAllProducts, getNews } from "@/lib/keystatic-content";

const HOST = "www.boholvending.com";
const KEY = "f32bfb75b20d29e81399a4b3739cb23e";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = "https://api.indexnow.org/indexnow";

export async function POST(request: Request) {
  if (!validSession((await cookies()).get(adminCookie)?.value)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as { urls?: string[] };
    let urlList = (body.urls || []).filter((u) => typeof u === "string" && u.startsWith(siteUrl));

    if (!urlList.length) {
      const [products, news] = await Promise.all([getAllProducts(), getNews()]);
      urlList = [
        `${siteUrl}/`,
        `${siteUrl}/vending-machines`,
        `${siteUrl}/solutions`,
        `${siteUrl}/oem-odm`,
        `${siteUrl}/manufacturing`,
        `${siteUrl}/about`,
        `${siteUrl}/insights`,
        `${siteUrl}/contact`,
        ...products.map((p) => `${siteUrl}/${p.routeType === "standalone-product" ? "products" : "vending-machines"}/${p.slug}`),
        ...news.slice(0, 50).map((n) => `${siteUrl}/insights/${n.slug}`),
      ];
    }

    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: HOST,
        key: KEY,
        keyLocation: KEY_LOCATION,
        urlList: Array.from(new Set(urlList)).slice(0, 200),
      }),
    });

    const text = (await res.text()).trim();
    return Response.json(
      {
        ok: res.status === 200 || res.status === 202,
        status: res.status,
        submittedCount: Math.min(urlList.length, 200),
        message: text || (res.status === 200 || res.status === 202 ? "IndexNow 已受理推送" : "IndexNow 返回异常状态"),
      },
      { status: res.ok ? 200 : 502 }
    );
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "IndexNow 请求失败" },
      { status: 500 }
    );
  }
}
