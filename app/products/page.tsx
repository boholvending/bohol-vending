import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getAllProducts } from "@/lib/keystatic-content";
import { BreadcrumbJson, SiteShell } from "@/components/site-shell";
import { siteUrl } from "@/lib/seo";
import styles from "./standalone-products.module.css";

export const metadata: Metadata = {
  title: "Retail Display Products | BOHOL",
  description: "Browse BOHOL project-based retail display products and request a specification review for your market, counter space and product assortment.",
  alternates: { canonical: "/products" },
};

export default async function StandaloneProductsPage() {
  const products = (await getAllProducts()).filter((product) => product.routeType === "standalone-product");
  return <SiteShell><BreadcrumbJson items={[{ name: "Home", url: siteUrl }, { name: "Products", url: `${siteUrl}/products` }]} /><main className={styles.page}>
    <p>BOHOL · PROJECT-BASED RETAIL FIXTURES</p><h1>Products beyond automated vending.</h1><p className={styles.intro}>These standalone retail products are separate from BOHOL&apos;s vending machines. Confirm each project&apos;s drawings, materials and commercial scope before ordering.</p>
    <div className={styles.grid}>{products.map((product) => <article key={product.slug}><Link href={`/products/${product.slug}`}><Image src={product.image} alt={`${product.name} illustrative concept`} width={1400} height={1750} sizes="(max-width: 700px) 100vw, 40vw"/><div><span>{product.category} · concept</span><h2>{product.name}</h2><p>{product.summary}</p><b>Request project details →</b></div></Link></article>)}</div>
  </main></SiteShell>;
}
