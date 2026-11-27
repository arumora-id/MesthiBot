import { faqStructuredData, type LandingQuestion } from "./landing-faq";
import { MESTHIBOT_ALTERNATE_DOWNLOAD_LINKS, MESTHIBOT_DOWNLOAD_LINKS, MESTHIBOT_LINKS } from "./landing-links";

export const MESTHIBOT_SITE_URL = "https://mesthibot.mesthi.com/";
export const MESTHIBOT_API_URL = "https://mesthibot-api.mesthi.com/";
export const MESTHIBOT_SITE_TITLE = "MesthiBot: Run a team of AI agents on your computer";
export const MESTHIBOT_SITE_DESCRIPTION =
  "A free desktop app that runs AI agents as a team on your own computer, with the ChatGPT, Claude, Gemini or Grok plan you already pay for, or your own model.";
export const MESTHIBOT_SOCIAL_IMAGE_URL = `${MESTHIBOT_SITE_URL}mesthibot-social.png`;
export const MESTHIBOT_X_HANDLE = "@MesthiBot_";
const MESTHIBOT_X_URL = "https://x.com/MesthiBot_";
const MESTHIBOT_REPOSITORY_URL = "https://github.com/arumora-id/MesthiBot";
const MESTHIBOT_PRODUCT_HUNT_URL = "https://www.producthunt.com/products/mesthibot-3";
const MESTHIBOT_LICENSE_URL = "https://polyformproject.org/licenses/noncommercial/1.0.0/";
const MESTHIBOT_ORGANIZATION_ID = `${MESTHIBOT_SITE_URL}#organization`;
const MESTHIBOT_WEBSITE_ID = `${MESTHIBOT_SITE_URL}#website`;
const MESTHIBOT_APPLICATION_ID = `${MESTHIBOT_SITE_URL}#app`;
export const MESTHIBOT_LOGO_URL = `${MESTHIBOT_SITE_URL}icon-512x512.png`;
export const MESTHIBOT_SOCIAL_IMAGE_ALT = "Meet MesthiBot on a dark grid background";

export const MESTHIBOT_SOCIAL_IMAGE_META = [
  { property: "og:image", content: MESTHIBOT_SOCIAL_IMAGE_URL },
  { property: "og:image:type", content: "image/png" },
  { property: "og:image:width", content: "1600" },
  { property: "og:image:height", content: "900" },
  { property: "og:image:alt", content: MESTHIBOT_SOCIAL_IMAGE_ALT },
] as const;

export const MESTHIBOT_SOCIAL_IMAGE_TAGS = {
  openGraph: MESTHIBOT_SOCIAL_IMAGE_META,
  twitter: [
    { name: "twitter:image", content: MESTHIBOT_SOCIAL_IMAGE_URL },
    { name: "twitter:image:alt", content: MESTHIBOT_SOCIAL_IMAGE_ALT },
  ],
} as const;

export interface PageSocialImage {
  path: string;
  alt: string;
}

export const MESTHIBOT_LEGAL_SOCIAL_IMAGE: PageSocialImage = {
  path: "/social/legal.jpg",
  alt: "Plain terms. No surprises. MesthiBot agents beside a paper map",
};

export function pageSocialImageMeta(image: PageSocialImage, siteUrl: string) {
  const url = new URL(image.path, siteUrl).toString();
  return {
    openGraph: [
      { property: "og:image", content: url },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1600" },
      { property: "og:image:height", content: "900" },
      { property: "og:image:alt", content: image.alt },
    ],
    twitter: [
      { name: "twitter:image", content: url },
      { name: "twitter:image:alt", content: image.alt },
    ],
  } as const;
}

const MESTHIBOT_PRODUCTION_HOSTS = new Set(["mesthibot.mesthi.com", "mesthibot-api.mesthi.com"]);

export function siteUrlForPage(pageUrl: URL): string {
  return MESTHIBOT_PRODUCTION_HOSTS.has(pageUrl.hostname) ? MESTHIBOT_SITE_URL : `${pageUrl.origin}/`;
}

export interface MesthiBotApplicationFacts {
  version: string;
  screenshot: string;
}

export function mesthiBotSoftwareApplication(facts: MesthiBotApplicationFacts) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": MESTHIBOT_APPLICATION_ID,
    name: "MesthiBot",
    url: MESTHIBOT_SITE_URL,
    image: MESTHIBOT_SOCIAL_IMAGE_URL,
    description: MESTHIBOT_SITE_DESCRIPTION,
    applicationCategory: "DeveloperApplication",
    applicationSubCategory: "AI agent app",
    operatingSystem: [
      "macOS 13 or later (Apple silicon or Intel)",
      "Windows 10 or later (x64)",
      "Linux (x64 or arm64)",
    ],
    downloadUrl: [
      MESTHIBOT_DOWNLOAD_LINKS.macos,
      MESTHIBOT_ALTERNATE_DOWNLOAD_LINKS.macos,
      MESTHIBOT_DOWNLOAD_LINKS.windows,
      MESTHIBOT_DOWNLOAD_LINKS.linux,
      MESTHIBOT_ALTERNATE_DOWNLOAD_LINKS.linux,
    ].map((path) => new URL(path, MESTHIBOT_SITE_URL).toString()),
    featureList: [
      "Runs Codex, Claude Code, Gemini (Antigravity), Grok and OpenCode agents",
      "Uses your ChatGPT, Claude, Google AI Pro or Ultra, or Grok plan",
      "Any OpenAI-compatible model server, also one on your own computer",
      "Agents that work as a team and keep their workspace and history",
      "Chats, files and workspaces stay on your computer",
      "iPhone and Android apps that connect to your own computer",
      "Free for noncommercial use",
    ],
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    softwareVersion: facts.version,
    screenshot: facts.screenshot,
    license: MESTHIBOT_LICENSE_URL,
    publisher: { "@id": MESTHIBOT_ORGANIZATION_ID },
    sameAs: [MESTHIBOT_REPOSITORY_URL, MESTHIBOT_PRODUCT_HUNT_URL],
  } as const;
}

export type MesthiBotSoftwareApplication = ReturnType<typeof mesthiBotSoftwareApplication>;

const MESTHIBOT_ORGANIZATION = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": MESTHIBOT_ORGANIZATION_ID,
  name: "MesthiBot",
  url: MESTHIBOT_SITE_URL,
  logo: MESTHIBOT_LOGO_URL,
  sameAs: [
    MESTHIBOT_REPOSITORY_URL,
    MESTHIBOT_X_URL,
    MESTHIBOT_LINKS.threads,
    MESTHIBOT_LINKS.linkedin,
    MESTHIBOT_LINKS.reddit,
    MESTHIBOT_LINKS.instagram,
    MESTHIBOT_LINKS.tiktok,
    MESTHIBOT_LINKS.facebook,
    MESTHIBOT_PRODUCT_HUNT_URL,
  ],
} as const;

const MESTHIBOT_WEBSITE = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": MESTHIBOT_WEBSITE_ID,
  name: "MesthiBot",
  url: MESTHIBOT_SITE_URL,
  publisher: { "@id": MESTHIBOT_ORGANIZATION_ID },
} as const;

export const MESTHIBOT_SECURITY_HEADERS = {
  "Permissions-Policy": "camera=(), geolocation=(), microphone=(), payment=(), usb=()",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
} as const;

export function mesthiBotRootHead(interLatinFont: string) {
  return {
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: MESTHIBOT_SITE_TITLE },
      { name: "description", content: MESTHIBOT_SITE_DESCRIPTION },
      { name: "application-name", content: "MesthiBot" },
      { name: "color-scheme", content: "dark" },
      { name: "theme-color", content: "#1a1a1a" },
    ],
    links: [
      {
        rel: "preload",
        as: "font" as const,
        type: "font/woff2",
        href: interLatinFont,
        crossorigin: "anonymous" as const,
      },
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      { rel: "icon", href: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "manifest", href: "/site.webmanifest" },
    ],
  };
}

const MESTHIBOT_HOME_SOCIAL_IMAGE: PageSocialImage = {
  path: "/social/home.jpg",
  alt: "Models come and go. Your team stays. MesthiBot agents on a paper planet",
};

export interface HomePageHead {
  title: string;
  description: string;
  questions: readonly LandingQuestion[];
  path: string;
  openGraphLocale: string;
  alternates: readonly { hreflang: string; path: string }[];
}

export function mesthiBotHomeHead(application: MesthiBotSoftwareApplication, siteUrl: string, page: HomePageHead) {
  const image = pageSocialImageMeta(MESTHIBOT_HOME_SOCIAL_IMAGE, siteUrl);
  const url = new URL(page.path, MESTHIBOT_SITE_URL).toString();
  const [fallback] = page.alternates;
  return {
    meta: [
      { title: page.title },
      { name: "description", content: page.description },
      { "script:ld+json": application },
      { "script:ld+json": MESTHIBOT_ORGANIZATION },
      { "script:ld+json": MESTHIBOT_WEBSITE },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "MesthiBot" },
      { property: "og:locale", content: page.openGraphLocale },
      { property: "og:url", content: url },
      { property: "og:title", content: page.title },
      { property: "og:description", content: page.description },
      ...image.openGraph,
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: MESTHIBOT_X_HANDLE },
      { name: "twitter:title", content: page.title },
      { name: "twitter:description", content: page.description },
      ...image.twitter,
      { "script:ld+json": faqStructuredData(page.questions) },
    ],
    links: [
      { rel: "canonical", href: url },
      ...page.alternates.map((alternate) => ({
        rel: "alternate",
        hreflang: alternate.hreflang,
        href: new URL(alternate.path, MESTHIBOT_SITE_URL).toString(),
      })),
      ...(fallback
        ? [{ rel: "alternate", hreflang: "x-default", href: new URL(fallback.path, MESTHIBOT_SITE_URL).toString() }]
        : []),
    ],
  };
}
