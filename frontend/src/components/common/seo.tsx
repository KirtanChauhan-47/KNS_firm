import { useEffect } from "react";
import { config, business } from "../../config/site";

function updateMeta(
  attribute: "name" | "property",
  key: string,
  value: string,
) {
  const existing = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"]`,
  );
  if (existing) {
    existing.content = value;
    return;
  }
  const meta = document.createElement("meta");
  meta.setAttribute(attribute, key);
  meta.content = value;
  document.head.append(meta);
}

export function Seo({
  title,
  description,
  path,
  noIndex = false,
  image = "/images/hero.webp",
}: {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
  image?: string;
}) {
  useEffect(() => {
    const fullTitle = title + " | Krishna Narmada Agro";
    const url = config.siteUrl + path;
    document.title = fullTitle;
    updateMeta("name", "description", description);
    updateMeta("property", "og:title", fullTitle);
    updateMeta("property", "og:description", description);
    updateMeta(
      "property",
      "og:image",
      image.startsWith("/") ? config.siteUrl + image : image,
    );
    updateMeta("property", "og:url", url);
    const structured =
      document.head.querySelector<HTMLScriptElement>("#business-schema") ??
      document.createElement("script");
    structured.id = "business-schema";
    structured.type = "application/ld+json";
    structured.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: business.name,
      url: config.siteUrl,
      email: business.email,
      telephone: business.contacts[0].tel,
    }).replace(/</g, "\\u003c");
    if (!structured.isConnected) document.head.append(structured);
    const canonical =
      document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]') ??
      document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = url;
    if (!canonical.isConnected) document.head.append(canonical);
    if (noIndex || config.preview)
      updateMeta("name", "robots", "noindex, nofollow");
    else document.head.querySelector('meta[name="robots"]')?.remove();
  }, [description, image, noIndex, path, title]);
  return null;
}
