import { getSiteUrl } from "./metadata";

export interface IndexNowResult {
  submitted: boolean;
  reason?: string;
  statusCode?: number;
}

/**
 * Server-side IndexNow instant indexing notification helper (Bing, DuckDuckGo, Yandex).
 * Stays safely dormant unless INDEXNOW_API_KEY is configured in production environment.
 */
export async function pingIndexNow(urls: string[]): Promise<IndexNowResult> {
  const apiKey = process.env.INDEXNOW_API_KEY;
  if (!apiKey) {
    return {
      submitted: false,
      reason: "INDEXNOW_API_KEY not configured",
    };
  }

  const siteUrl = getSiteUrl();
  const host = new URL(siteUrl).host;
  const absoluteUrls = urls.map((u) =>
    u.startsWith("http://") || u.startsWith("https://")
      ? u
      : `${siteUrl}${u.startsWith("/") ? u : `/${u}`}`
  );

  try {
    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key: apiKey,
        keyLocation: `${siteUrl}/${apiKey}.txt`,
        urlList: absoluteUrls,
      }),
    });
    return {
      submitted: response.ok,
      statusCode: response.status,
    };
  } catch (err) {
    return {
      submitted: false,
      reason: err instanceof Error ? err.message : "Network error",
    };
  }
}
