"use client";
import { Globe2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

const ZH_TOP_ROUTES = new Set([
  "vending-machines",
  "solutions",
  "oem-odm",
  "projects",
  "manufacturing",
  "insights",
  "about",
  "contact",
]);

const ZH_SUB_ROUTES: Record<string, Set<string>> = {
  "vending-machines": new Set([
    "wall-mounted-smart-vending-machine",
    "vape-vending-machine",
    "cold-drink-vending-machine",
    "elevator-vending-machine",
    "eyelash-vending-machine",
    "card-vending-machine",
  ]),
  insights: new Set([
    "delivery-system",
    "custom-machine-checklist",
    "serviceable-design",
  ]),
  projects: new Set([
    "beauty-retail",
    "cold-drink-network",
    "office-smart-store",
    "apartment-lobby-vending",
    "hotel-lobby-vending",
    "gym-vending",
    "hospital-vending",
    "school-campus-vending",
    "public-building-vending",
    "commercial-breakroom-vending",
    "residential-tower-vending",
    "dessert-bakery-vending",
    "customer-pickup-vending",
    "distributor-showroom-vending",
  ]),
};

function resolveZhTarget(cleanPath: string): string {
  const segments = cleanPath.split("/").filter(Boolean);
  if (segments.length === 0) return "/zh";
  const [section, slug] = segments;
  if (section === "products" || section === "vending") return "/zh/vending-machines";
  if (!ZH_TOP_ROUTES.has(section)) return "/zh";
  if (segments.length === 1) return `/zh/${section}`;
  if (segments.length === 2 && ZH_SUB_ROUTES[section]?.has(slug)) {
    return `/zh/${section}/${slug}`;
  }
  return `/zh/${section}`;
}

export function LanguageSwitcher({ dark = true }: { dark?: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const isZh = path === "/zh" || path.startsWith("/zh/");

  function change(value: string) {
    const clean = isZh ? path.replace(/^\/zh/, "") || "/" : path;
    const root = document.documentElement;
    const previousBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previousBehavior;
    if (value === "zh") {
      router.push(resolveZhTarget(clean), { scroll: true });
    } else {
      router.push(clean, { scroll: true });
    }
  }

  return (
    <label className={`language-switcher ${dark ? "on-dark" : ""}`}>
      <Globe2 size={16} />
      <span className="sr-only">Language</span>
      <select
        value={isZh ? "zh" : "en"}
        onChange={(e) => change(e.target.value)}
        aria-label="Choose language"
      >
        <option value="en">EN</option>
        <option value="zh">中文</option>
      </select>
    </label>
  );
}
