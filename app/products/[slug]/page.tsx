import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { getAllProducts, getProduct } from "@/lib/keystatic-content";
import { BreadcrumbJson, SiteShell } from "@/components/site-shell";
import { EnquirySection } from "@/components/enquiry-section";
import { faqJsonLd, siteUrl } from "@/lib/seo";
import styles from "./page.module.css";

const imageAlt = [
  "Illustrative countertop vape display stand concept for B2B review",
  "Concept showing a colorful vape assortment in a countertop display",
  "Close-up concept image of the countertop display front panel",
  "Illustrative frame and base layout for a countertop display fixture",
  "OEM and ODM branding concept for a countertop vape display stand",
  "Illustrative assembly workflow, not factory photography or a production record",
  "Illustrative adult-only retail placement scene, not a customer installation",
];

export async function generateStaticParams() {
  return (await getAllProducts()).filter((product) => product.routeType === "standalone-product").map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product || product.routeType !== "standalone-product") return {};
  const title = product.seoTitle || `${product.name} | BOHOL`;
  const description = product.seoDescription || product.summary;
  const image = product.ogImage || product.image;
  return {
    title: { absolute: title },
    description,
    keywords: product.seoKeywords ? [...product.seoKeywords] : undefined,
    alternates: { canonical: product.canonicalUrl || `/products/${slug}` },
    openGraph: { type: "website", title, description, images: [{ url: image, alt: `${product.name} concept image` }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function StandaloneProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product || product.routeType !== "standalone-product") notFound();
  const images = [product.image, ...(product.gallery || [])].filter((image, index, all) => image && all.indexOf(image) === index);
  const faqs = product.faq || [];
  const canonical = product.canonicalUrl || `${siteUrl}/products/${slug}`;
  return <SiteShell>
    <BreadcrumbJson items={[{ name: "Home", url: siteUrl }, { name: "Products", url: `${siteUrl}/products` }, { name: product.name, url: canonical }]} />
    {!!faqs.length && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(faqs.map((item) => ({ q: item.question, a: item.answer })))).replace(/</g, "\\u003c") }} />}
    <main className={styles.page}>
      <div className={styles.eyebrow}>BOHOL RETAIL DISPLAY · PROJECT-BASED CONCEPT</div>
      <div className={styles.hero}>
        <div className={styles.copy}>
          <p className={styles.kicker}>STANDALONE RETAIL FIXTURE · NOT A VENDING MACHINE</p>
          <h1>{product.name}</h1>
          <p className={styles.lede}>{product.summary}</p>
          <p className={styles.notice}>The images on this page are illustrative concepts. Dimensions, materials, capacity, price and production details are not yet specified; confirm them in an approved drawing and written quotation.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="#enquiry">Request a project quote <ArrowUpRight size={17}/></Link>
            <a className={styles.secondary} href="https://wa.me/8619128839757?text=Hello%20BOHOL%2C%20I%27m%20interested%20in%20the%20countertop%20vape%20display%20stand." target="_blank" rel="noreferrer">WhatsApp BOHOL</a>
          </div>
        </div>
        <figure className={styles.heroImage}>
          <Image src={images[0]} alt={imageAlt[0]} width={1400} height={1750} priority sizes="(max-width: 800px) 100vw, 52vw" />
          <figcaption>Illustrative concept image · final product is subject to approved specification</figcaption>
        </figure>
      </div>

      <section className={styles.specSection} aria-labelledby="scope-title">
        <div><p className={styles.kicker}>WHAT IS CONFIRMED</p><h2 id="scope-title">Start with a clear project brief.</h2><p>The current reference set establishes a proposed presentation direction only. Final construction and commercial terms need buyer and supplier approval.</p></div>
        <dl>{(product.specifications || []).map((item) => <div key={item.key}><dt>{item.key}</dt><dd>{item.value}</dd></div>)}</dl>
      </section>

      <section className={styles.gallerySection} aria-labelledby="gallery-title">
        <div className={styles.sectionHead}><div><p className={styles.kicker}>VISUAL REFERENCES</p><h2 id="gallery-title">Review the concept set.</h2></div><p>All images are concepts, not factory records or customer deployment photos.</p></div>
        <div className={styles.gallery}>{images.slice(1).map((src, index) => <figure key={src}><Image src={src} alt={imageAlt[index + 1] || `Countertop vape display stand illustrative concept ${index + 2}`} width={1400} height={1750} sizes="(max-width: 700px) 100vw, 33vw" /><figcaption>{imageAlt[index + 1] || "Illustrative display stand concept"}</figcaption></figure>)}</div>
      </section>

      <section className={styles.process}>
        <p className={styles.kicker}>BEFORE QUOTATION</p><h2>What to send BOHOL</h2>
        <ol><li><b>Counter details</b><span>Usable width, depth, height and placement photos.</span></li><li><b>Actual assortment</b><span>Product samples or accurate package dimensions and weights.</span></li><li><b>Artwork</b><span>Approved logo files, print artwork and color references.</span></li><li><b>Order scope</b><span>Destination market, requested quantity and shipping destination.</span></li><li><b>Retail approval</b><span>Confirmation that local display, advertising and age rules permit the intended placement.</span></li></ol>
        <p className={styles.compliance}>Vape product display and sale are subject to jurisdiction and site rules. The retailer is responsible for verifying the applicable requirements before ordering or use. Review the <Link href="/insights/countertop-vape-display-stand-buyer-guide">countertop display buyer guide</Link> and the original <a href="https://www.fda.gov/tobacco-products/retail-sales-tobacco-products/selling-tobacco-products-retail-stores" target="_blank" rel="noreferrer">U.S. FDA retailer guidance</a> or <a href="https://www.gov.uk/government/publications/advice-for-retailers-and-producers" target="_blank" rel="noreferrer">UK retailer guidance</a> for their respective jurisdictions.</p>
      </section>

      <section className={styles.faqSection} aria-labelledby="faq-title"><p className={styles.kicker}>BUYER QUESTIONS</p><h2 id="faq-title">Before you specify the fixture</h2>{faqs.map((item) => <details key={item.question}><summary>{item.question}</summary><p>{item.answer}</p></details>)}</section>
      <div className={styles.related}><span>Looking for automated dispensing?</span><Link href="/vending-machines/vape-vending-machine">View the separate vape vending machine <ArrowUpRight size={16}/></Link><Link href="/oem-odm">Explore OEM/ODM services <ArrowUpRight size={16}/></Link></div>
    </main>
    <EnquirySection productName={product.name} />
  </SiteShell>;
}
