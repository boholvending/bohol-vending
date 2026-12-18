// The public SEO origin must not drift with a preview/server environment value.
export const siteUrl = "https://www.boholvending.com";

export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${siteUrl}/#organization`,
  name: "BOHOL",
  alternateName: "BOHOL Vending",
  url: siteUrl,
  logo: `${siteUrl}/images/brand/bohol-logo.webp`,
  description: "Source-direct intelligent vending machine manufacturer based in Panyu, Guangzhou, Guangdong, China, providing OEM/ODM automated retail equipment to 30+ countries.",
  foundingDate: "2018",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Panyu, Guangzhou",
    addressRegion: "Guangdong",
    addressCountry: "CN",
  },
  areaServed: ["US", "CA", "GB", "EU", "AU", "AE", "SG"],
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "sales",
    email: "sales@boholvending.com",
    url: `${siteUrl}/contact`,
    availableLanguage: ["English", "Chinese"],
  },
  knowsAbout: [
    "Intelligent vending machines",
    "OEM vending machine manufacturing",
    "ODM automated retail engineering",
    "Custom vending hardware and payment integration",
  ],
};

export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${siteUrl}/#website`,
  name: "BOHOL Vending",
  url: siteUrl,
  publisher: { "@id": `${siteUrl}/#organization` },
  about: [
    "vending",
    "vending machines",
    "custom vending machines",
    "smart vending",
    "OEM vending machine manufacturing",
  ],
};

export function productJsonLd(product: {
  slug: string;
  name: string;
  summary: string;
  image: string;
  category: string;
  routeType?: string;
  specifications?: readonly { readonly key: string; readonly value: string }[];
  productAttributes?: readonly { readonly name: string; readonly value: string }[];
}) {
  const image = product.image.startsWith("http") ? product.image : `${siteUrl}${product.image}`;
  const basePath = product.routeType === "standalone-product" ? "products" : "vending-machines";
  const url = `${siteUrl}/${basePath}/${product.slug}`;
  const properties = [
    ...(product.specifications || []).map((spec) => ({
      "@type": "PropertyValue",
      name: spec.key,
      value: spec.value,
    })),
    ...(product.productAttributes || []).map((attr) => ({
      "@type": "PropertyValue",
      name: attr.name,
      value: attr.value,
    })),
  ];
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: product.name,
    description: product.summary,
    image: [image],
    category: product.category,
    url,
    brand: { "@type": "Brand", name: "BOHOL" },
    manufacturer: { "@id": `${siteUrl}/#organization` },
    ...(properties.length > 0 ? { additionalProperty: properties } : {}),
  };
}

export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
