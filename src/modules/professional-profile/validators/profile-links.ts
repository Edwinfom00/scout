import type { LinkKind } from "@/modules/professional-profile/@types";

const PORTFOLIO_HOSTS = [
  "behance.net",
  "dribbble.com",
  "artstation.com",
  "notion.site",
  "read.cv",
  "cargo.site",
];

function withProtocol(value: string) {
  return /^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`;
}

export function normalizeProfileUrl(value: string): string | null {
  const trimmed = value
    .normalize("NFC")
    .trim()
    .replace(/[),.;]+$/u, "");
  if (trimmed === "" || /\s/.test(trimmed)) return null;
  let url: URL;
  try {
    url = new URL(withProtocol(trimmed));
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (!url.hostname.includes(".") || url.username !== "" || url.password !== "")
    return null;
  const path = url.pathname === "/" ? "" : url.pathname.replace(/\/+$/u, "");
  return `${url.protocol}//${url.hostname.toLowerCase()}${url.port ? `:${url.port}` : ""}${path}${url.search}${url.hash}`;
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./u, "");
  } catch {
    return "";
  }
}

function isHost(host: string, domain: string) {
  return host === domain || host.endsWith(`.${domain}`);
}

export function linkKindOf(url: string): LinkKind {
  const host = hostOf(url);
  if (isHost(host, "linkedin.com")) return "linkedin";
  if (isHost(host, "github.com") || isHost(host, "gitlab.com")) return "github";
  if (PORTFOLIO_HOSTS.some((domain) => isHost(host, domain)))
    return "portfolio";
  return "website";
}

export function urlComparisonKey(url: string) {
  return url
    .replace(/^https?:\/\/(www\.)?/iu, "")
    .replace(/\/+$/u, "")
    .toLocaleLowerCase("en");
}
