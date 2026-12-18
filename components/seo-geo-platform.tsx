"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ExternalLink,
  Globe,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { SeoGeoAuditReport } from "@/lib/seo-geo-audit";
import s from "./admin-workspace.module.css";

type GscResponse = {
  totals?: { clicks: number; impressions: number; ctr: number; position: number };
  rows?: { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }[];
  error?: string;
};

type Ga4Response = {
  summary?: {
    activeUsers?: number;
    sessions?: number;
    screenPageViews?: number;
    bounceRate?: number;
  };
  countries?: { country: string; activeUsers: number }[];
  error?: string;
};

function scoreColor(score: number) {
  if (score >= 85) return { color: "#14613e", background: "#e3f3e9" };
  if (score >= 65) return { color: "#165480", background: "#e4f2ff" };
  return { color: "#9d241b", background: "#fff1ef" };
}

export function SeoGeoPlatform({ report }: { report: SeoGeoAuditReport }) {
  const [filterType, setFilterType] = useState<"all" | "product" | "article">("all");
  const [onlyIssues, setOnlyIssues] = useState(false);
  const [search, setSearch] = useState("");
  const [indexNowState, setIndexNowState] = useState<{
    loading: boolean;
    message?: string;
    ok?: boolean;
  }>({ loading: false });
  const [showAllCrawlers, setShowAllCrawlers] = useState(false);
  const [crawlerSearch, setCrawlerSearch] = useState("");
  const [gscState, setGscState] = useState<{ loading: boolean; data?: GscResponse; error?: string }>({
    loading: true,
  });
  const [ga4State, setGa4State] = useState<{ loading: boolean; data?: Ga4Response; error?: string }>({
    loading: true,
  });
  const [probePath, setProbePath] = useState("/vending-machines");
  const [probeState, setProbeState] = useState<{
    loading: boolean;
    error?: string;
    data?: {
      checkedAt: string;
      targetUrl: string;
      botResults: {
        bot: string;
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
      }[];
      infraChecks: { name: string; url: string; status: number; ok: boolean; bytes: number }[];
    };
  }>({ loading: false });

  async function runLiveProbe(pathOverride?: string) {
    setProbeState((prev) => ({ ...prev, loading: true, error: undefined }));
    try {
      const res = await fetch("/api/admin/seo-geo-probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetPath: pathOverride ?? probePath }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProbeState({ loading: false, error: data.error || "检测失败" });
      } else {
        setProbeState({ loading: false, data });
      }
    } catch {
      setProbeState({ loading: false, error: "网络请求失败" });
    }
  }

  useEffect(() => {
    let active = true;
    void runLiveProbe("/vending-machines");

    fetch("/api/admin/google-search-console/data?days=28&dimension=query")
      .then(async (res) => {
        const json = (await res.json()) as GscResponse;
        if (!active) return;
        if (!res.ok || json.error) {
          setGscState({ loading: false, error: json.error || `HTTP ${res.status}` });
        } else {
          setGscState({ loading: false, data: json });
        }
      })
      .catch(() => {
        if (active) setGscState({ loading: false, error: "GSC 请求失败" });
      });

    fetch("/api/admin/google-analytics/data")
      .then(async (res) => {
        const json = (await res.json()) as Ga4Response;
        if (!active) return;
        if (!res.ok || json.error) {
          setGa4State({ loading: false, error: json.error || `HTTP ${res.status}` });
        } else {
          setGa4State({ loading: false, data: json });
        }
      })
      .catch(() => {
        if (active) setGa4State({ loading: false, error: "GA4 请求失败" });
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredItems = report.items.filter((item) => {
    if (filterType !== "all" && item.type !== filterType) return false;
    if (onlyIssues && item.score >= 85) return false;
    if (
      search &&
      !item.title.toLowerCase().includes(search.toLowerCase()) &&
      !item.slug.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  async function triggerIndexNow() {
    setIndexNowState({ loading: true });
    try {
      const res = await fetch("/api/admin/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        submittedCount?: number;
        status?: number;
        message?: string;
        error?: string;
      };
      if (res.ok && data.ok) {
        setIndexNowState({
          loading: false,
          ok: true,
          message: `已向 IndexNow 推送 ${data.submittedCount} 个核心 URL（HTTP ${data.status}）`,
        });
      } else {
        setIndexNowState({
          loading: false,
          ok: false,
          message: data.error || data.message || "推送失败",
        });
      }
    } catch {
      setIndexNowState({ loading: false, ok: false, message: "网络请求失败" });
    }
  }

  return (
    <div className={s.gscDashboard}>
      {/* 1. 核心指标总览 */}
      <section className={`${s.panel} ${s.gscOverview}`}>
        <div className={s.gaHead}>
          <div>
            <h2>BOHOL 全球 SEO &amp; GEO 品牌出海指挥台</h2>
            <p>
              实时审计产品页与采购指南的搜索引擎（Google / Bing）及生成式 AI 引擎（ChatGPT / Perplexity / Claude / Gemini）可见度。
            </p>
            <small>审计生成时间：{new Date(report.generatedAt).toLocaleString("zh-CN", { hour12: false })}</small>
          </div>
          <div className={s.gaButtons}>
            <button
              type="button"
              className={s.gscRefresh}
              onClick={triggerIndexNow}
              disabled={indexNowState.loading}
            >
              {indexNowState.loading ? <RefreshCw size={15} className={s.spin} /> : <Send size={15} />}
              {indexNowState.loading ? "推送中…" : "一键推送 IndexNow"}
            </button>
          </div>
        </div>

        {indexNowState.message && (
          <p className={indexNowState.ok ? s.formSuccess : s.formError} role="status">
            {indexNowState.message}
          </p>
        )}

        <div className={s.gscMetrics} style={{ marginTop: 20 }}>
          <div>
            <span>全站 SEO/GEO 综合评分</span>
            <b>{report.overallScore} / 100</b>
          </div>
          <div>
            <span>产品页平均分（{report.totalProducts} 个）</span>
            <b>{report.productAvgScore} / 100</b>
          </div>
          <div>
            <span>文章/指南平均分（{report.totalArticles} 篇）</span>
            <b>{report.articleAvgScore} / 100</b>
          </div>
          <div>
            <span>AI 爬虫放行矩阵</span>
            <b>{report.aiCrawlersAllowed.length} 个引擎</b>
          </div>
        </div>
      </section>

      {/* 1.5 Google Search Console & GA4 真实搜索与流量数据 */}
      <section className={s.panel}>
        <div className={s.gscHeading}>
          <TrendingUp size={20} />
          <div>
            <h2>Google 真实搜索表现与流量数据（近 28 天实时拉取）</h2>
            <p>直接读取网站后台已连接的 Google Search Console 与 GA4 真实数据；未授权时如实提示，绝不展示模拟数值。</p>
          </div>
        </div>

        {gscState.loading ? (
          <p style={{ marginTop: 14 }}>正在拉取 Google Search Console 真实数据…</p>
        ) : gscState.data?.totals ? (
          <>
            <div className={s.gscMetrics} style={{ marginTop: 16 }}>
              <div>
                <span>GSC 真实点击量（28 天）</span>
                <b>{gscState.data.totals.clicks}</b>
              </div>
              <div>
                <span>GSC 真实曝光量（28 天）</span>
                <b>{gscState.data.totals.impressions}</b>
              </div>
              <div>
                <span>平均点击率（CTR）</span>
                <b>{(gscState.data.totals.ctr * 100).toFixed(2)}%</b>
              </div>
              <div>
                <span>平均排名位置</span>
                <b>{gscState.data.totals.position.toFixed(1)}</b>
              </div>
            </div>
            {gscState.data.rows && gscState.data.rows.length > 0 && (
              <div className={s.tableWrap} style={{ marginTop: 16 }}>
                <table>
                  <thead>
                    <tr>
                      <th>真实搜索词（Top Queries）</th>
                      <th>点击量</th>
                      <th>曝光量</th>
                      <th>CTR</th>
                      <th>平均排名</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gscState.data.rows.slice(0, 10).map((row, idx) => (
                      <tr key={idx}>
                        <td><b>{row.keys[0]}</b></td>
                        <td>{row.clicks}</td>
                        <td>{row.impressions}</td>
                        <td>{(row.ctr * 100).toFixed(2)}%</td>
                        <td>{row.position.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : (
          <p className={s.formError} style={{ marginTop: 14 }}>
            Google Search Console 尚未连接或授权已过期（{gscState.error}）。请前往{" "}
            <Link href="/bohol-control-7e9c2f/indexing" style={{ color: "#175d9a", textDecoration: "underline" }}>
              Google 收录页
            </Link>{" "}
            完成 OAuth 授权后，这里将自动显示真实搜索词、点击量与排名数据。
          </p>
        )}

        {!ga4State.loading && ga4State.data?.summary && (
          <div className={s.gscMetrics} style={{ marginTop: 16 }}>
            <div>
              <span>GA4 活跃访客</span>
              <b>{ga4State.data.summary.activeUsers ?? 0}</b>
            </div>
            <div>
              <span>GA4 会话数</span>
              <b>{ga4State.data.summary.sessions ?? 0}</b>
            </div>
            <div>
              <span>GA4 页面浏览量</span>
              <b>{ga4State.data.summary.screenPageViews ?? 0}</b>
            </div>
            <div>
              <span>GA4 跳出率</span>
              <b>{ga4State.data.summary.bounceRate != null ? `${(ga4State.data.summary.bounceRate * 100).toFixed(1)}%` : "—"}</b>
            </div>
          </div>
        )}
      </section>

      {/* 2. AI 原生基础设施与爬虫状态 */}
      <section className={s.panel}>
        <div className={s.gscHeading}>
          <Bot size={20} />
          <div>
            <h2>AI 原生基础设施（2026 GEO 标准）</h2>
            <p>动态生成面向大语言模型与搜索引擎的机器可读入口，确保产品规格与认证信息无损进入 AI 上下文窗口。</p>
          </div>
        </div>

        <div className={s.indexingGrid}>
          <div>
            <CheckCircle2 size={18} />
            <span>
              <b>动态 /llms.txt（AI 导航索引）</b>
              <small>实时聚合所有已发布产品平台与买家指南，供 ChatGPT / Claude / Perplexity 快速理解全站结构。</small>
            </span>
          </div>
          <div>
            <CheckCircle2 size={18} />
            <span>
              <b>动态 /llms-full.txt（完整知识库）</b>
              <small>单文件输出全部机型规格、MOQ、交期、目标市场、FAQ 与权威来源，避免 AI 抓取遗漏。</small>
            </span>
          </div>
          <div>
            <CheckCircle2 size={18} />
            <span>
              <b>Schema.org 实体图谱（JSON-LD）</b>
              <small>Organization（2018 建厂/广州番禺/全球服务区域）+ Product PropertyValue + Article + FAQPage 互联。</small>
            </span>
          </div>
          <div>
            <CheckCircle2 size={18} />
            <span>
              <b>AI 与搜索引擎爬虫白名单（robots.txt）</b>
              <small>
                已显式放行 {report.aiCrawlersAllowed.length} 个主流 AI、LLM 与搜索引擎（含{" "}
                {report.aiCrawlersAllowed.slice(0, 12).join(" · ")} 等全矩阵）。
              </small>
            </span>
          </div>
        </div>

        <div className={s.actions}>
          <a href="/llms.txt" target="_blank" rel="noreferrer">
            查看 /llms.txt <ExternalLink size={14} />
          </a>
          <a href="/llms-full.txt" target="_blank" rel="noreferrer">
            查看 /llms-full.txt <ExternalLink size={14} />
          </a>
          <a href="/sitemap.xml" target="_blank" rel="noreferrer">
            查看 /sitemap.xml <ExternalLink size={14} />
          </a>
          <a href="/robots.txt" target="_blank" rel="noreferrer">
            查看 /robots.txt <ExternalLink size={14} />
          </a>
          <button
            type="button"
            className={s.gscRefresh}
            style={{ padding: "6px 12px", minHeight: 34, fontSize: 13 }}
            onClick={() => setShowAllCrawlers((v) => !v)}
          >
            {showAllCrawlers ? "收起 405 个引擎清单" : `展开查看全部 ${report.aiCrawlersAllowed.length} 个放行引擎`}
          </button>
        </div>

        {showAllCrawlers && (
          <div style={{ marginTop: 16, padding: 16, background: "#f7fafc", border: "1px solid #dce6ef", borderRadius: 8 }}>
            <div className={s.filters} style={{ marginBottom: 12 }}>
              <label>
                <Search size={16} />
                <input
                  aria-label="筛选爬虫名称"
                  placeholder="搜索爬虫名称（如 GPTBot、DeepSeek、Yandex）…"
                  value={crawlerSearch}
                  onChange={(e) => setCrawlerSearch(e.target.value)}
                />
              </label>
              <span className={s.gscCount}>
                匹配{" "}
                {
                  report.aiCrawlersAllowed.filter((c) =>
                    c.toLowerCase().includes(crawlerSearch.toLowerCase())
                  ).length
                }{" "}
                个引擎
              </span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, maxHeight: 240, overflowY: "auto" }}>
              {report.aiCrawlersAllowed
                .filter((c) => c.toLowerCase().includes(crawlerSearch.toLowerCase()))
                .map((crawler) => (
                  <span
                    key={crawler}
                    style={{
                      fontSize: 12,
                      padding: "3px 8px",
                      background: "#fff",
                      border: "1px solid #dce6ef",
                      borderRadius: 4,
                      color: "#172b42",
                    }}
                  >
                    {crawler}
                  </span>
                ))}
            </div>
          </div>
        )}
      </section>

      {/* 2.5 在线 AI 爬虫实测台 */}
      <section className={s.panel}>
        <div className={s.gscHeading}>
          <Bot size={20} />
          <div>
            <h2>在线 AI 爬虫实测台（模拟 GPTBot / PerplexityBot / ClaudeBot / Googlebot）</h2>
            <p>直接向线上生产环境发起实时抓取检测，验证各 AI 引擎与搜索引擎收到的 HTTP 状态、Meta、Canonical、JSON-LD 实体与页面延迟。</p>
          </div>
        </div>

        <form
          className={s.gscInspectForm}
          onSubmit={(e) => {
            e.preventDefault();
            void runLiveProbe();
          }}
        >
          <label htmlFor="geo-probe-path">输入要实测的线上路径（例如 /、/vending-machines、/insights/eyelash-vending-machine-buyer-guide）</label>
          <div>
            <input
              id="geo-probe-path"
              value={probePath}
              onChange={(e) => setProbePath(e.target.value)}
              placeholder="/vending-machines"
            />
            <button type="submit" disabled={probeState.loading}>
              {probeState.loading ? <RefreshCw size={15} className={s.spin} /> : <Search size={15} />}
              {probeState.loading ? "实测抓取中…" : "立即实测 AI 爬虫"}
            </button>
          </div>
        </form>

        {probeState.error && <p className={s.formError}>{probeState.error}</p>}

        {probeState.data && (
          <div style={{ marginTop: 20 }}>
            <p>
              实测目标：<b>{probeState.data.targetUrl}</b>（{new Date(probeState.data.checkedAt).toLocaleString("zh-CN", { hour12: false })}）
            </p>
            <div className={s.gaMetrics} style={{ marginTop: 12 }}>
              {probeState.data.infraChecks.map((inf) => (
                <div key={inf.name}>
                  <span>{inf.name}</span>
                  <b>{inf.ok ? `HTTP ${inf.status} (${inf.bytes} B)` : `异常 (${inf.status})`}</b>
                </div>
              ))}
            </div>
            <div className={s.tableWrap} style={{ marginTop: 16 }}>
              <table>
                <thead>
                  <tr>
                    <th>模拟爬虫</th>
                    <th>HTTP 状态</th>
                    <th>延迟</th>
                    <th>SEO 基础（Title / Canonical / Desc）</th>
                    <th>Schema.org 实体</th>
                    <th>结构（H1 / H2 / AnswerBox）</th>
                  </tr>
                </thead>
                <tbody>
                  {probeState.data.botResults.map((b) => (
                    <tr key={b.bot}>
                      <td><b>{b.bot}</b></td>
                      <td>
                        <span className={b.ok ? s.published : s.draft}>
                          {b.ok ? `HTTP ${b.status}` : `失败 (${b.status})`}
                        </span>
                      </td>
                      <td>{b.latencyMs} ms</td>
                      <td>
                        <small>
                          Title: {b.title ? "✓" : "✗"} · Canonical: {b.hasCanonical ? "✓" : "✗"} · Desc: {b.hasDescription ? "✓" : "✗"}
                        </small>
                      </td>
                      <td>
                        <small>{b.jsonLdTypes.length ? b.jsonLdTypes.join(", ") : "无"}</small>
                      </td>
                      <td>
                        <small>
                          H1:{b.h1Count} · H2:{b.h2Count} · GEO框:{b.hasAnswerBox ? "✓" : "—"}
                        </small>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* 3. 出海目标市场覆盖矩阵 */}
      <section className={s.panel}>
        <div className={s.gscHeading}>
          <Globe size={20} />
          <div>
            <h2>全球出海市场覆盖矩阵</h2>
            <p>统计各重点出海区域在已发布产品中的结构化标记覆盖数，指导区域化着陆页与合规内容建设。</p>
          </div>
        </div>

        <div className={s.gaMetrics}>
          {report.marketCoverage.map((m) => (
            <div key={m.region}>
              <span>{m.label}</span>
              <b>{m.productCount} 款产品</b>
            </div>
          ))}
        </div>
      </section>

      {/* 4. 关键词同类竞争（Cannibalization）预警 */}
      {report.cannibalizationWarnings.length > 0 && (
        <section className={s.panel}>
          <div className={s.gscHeading}>
            <AlertTriangle size={20} />
            <div>
              <h2>内容同类竞争（Keyword Cannibalization）预警</h2>
              <p>以下文章标题核心词高度重合，建议在后续优化中明确区分买家意图或合并内链权重。</p>
            </div>
          </div>
          <div className={s.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th>页面 A</th>
                  <th>页面 B</th>
                  <th>重合核心词</th>
                </tr>
              </thead>
              <tbody>
                {report.cannibalizationWarnings.map((w, idx) => (
                  <tr key={idx}>
                    <td>{w.titleA}</td>
                    <td>{w.titleB}</td>
                    <td>
                      <span className={s.draft}>{w.sharedTokens.join(", ")}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 5. 逐页 SEO & GEO 实时体检表 */}
      <section className={s.panel}>
        <div className={s.gscHeading}>
          <Sparkles size={20} />
          <div>
            <h2>全站内容 SEO &amp; GEO 逐页诊断（按待优化优先级排序）</h2>
            <p>重点检查：GEO 首段直接答案、权威外部引用（≥2）、FAQ 结构化问答（≥3）、产品 PropertyValue 参数、WebP 英文命名规范。</p>
          </div>
        </div>

        <div className={s.filters} style={{ marginTop: 18 }}>
          <label>
            <Search size={17} />
            <input
              aria-label="搜索页面标题或 slug"
              placeholder="搜索标题或 slug…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label="内容类型"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as "all" | "product" | "article")}
          >
            <option value="all">全部类型（{report.items.length}）</option>
            <option value="product">产品页（{report.totalProducts}）</option>
            <option value="article">文章/指南（{report.totalArticles}）</option>
          </select>
          <label style={{ border: "none", padding: "4px 6px", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={onlyIssues}
              onChange={(e) => setOnlyIssues(e.target.checked)}
              style={{ width: "auto", minWidth: "auto" }}
            />
            只看需优化页面（&lt; 85 分）
          </label>
          <span className={s.gscCount}>显示 {filteredItems.length} 条</span>
        </div>

        <div className={s.tableWrap}>
          <table>
            <thead>
              <tr>
                <th>页面标题 / Slug</th>
                <th>类型</th>
                <th>SEO/GEO 评分</th>
                <th>关键信号（答案 / FAQ / 引用 / WebP）</th>
                <th>待优化项</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const badge = scoreColor(item.score);
                return (
                  <tr key={item.id}>
                    <td>
                      <b>{item.title}</b>
                      <small>{item.slug}</small>
                    </td>
                    <td>{item.type === "product" ? "产品" : "文章"}</td>
                    <td>
                      <span
                        className={s.published}
                        style={{ color: badge.color, background: badge.background, fontWeight: 700 }}
                      >
                        {item.score} 分
                      </span>
                    </td>
                    <td>
                      <small>
                        GEO答案: {item.hasGeoSummary ? "✓" : "✗"} · FAQ: {item.faqCount} · 引用: {item.sourceCount} · WebP:{" "}
                        {item.isWebpImage && item.hasDescriptiveImageName ? "✓" : "需检查"}
                      </small>
                    </td>
                    <td>
                      {item.issues.length ? (
                        <small style={{ color: "#78521d" }}>
                          {item.issues.map((iss) => iss.label).join("；")}
                        </small>
                      ) : (
                        <span className={s.gscSuccess}>
                          <CheckCircle2 size={14} /> 已达标
                        </span>
                      )}
                    </td>
                    <td>
                      <Link href={item.editHref}>编辑修复</Link>
                      <a href={item.url} target="_blank" rel="noreferrer">
                        线上页 <ExternalLink size={13} />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
