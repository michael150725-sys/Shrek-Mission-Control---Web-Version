// Small fetch helpers for outside data sources. Errors never include the URL, because some
// URLs carry API keys and error text can end up in logs.
const UA = "AngryMaleVet-MissionControl/1.0";

async function request(url: string, headers: Record<string, string> = {}, timeoutMs = 12000): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { headers: { "user-agent": UA, ...headers }, signal: ctrl.signal, cache: "no-store" });
    if (!res.ok) throw new HttpError(res.status);
    return res;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new Error("network_error");
  } finally {
    clearTimeout(timer);
  }
}

export class HttpError extends Error {
  status: number;
  constructor(status: number) {
    super(`http_${status}`);
    this.status = status;
  }
}

export async function getJson<T>(url: string, headers: Record<string, string> = {}): Promise<T> {
  const res = await request(url, { accept: "application/json", ...headers });
  return (await res.json()) as T;
}

export async function getText(url: string, headers: Record<string, string> = {}, timeoutMs?: number): Promise<string> {
  const res = await request(url, headers, timeoutMs);
  return await res.text();
}

// Some public sites turn away unfamiliar clients. These headers look like an ordinary browser.
export const BROWSER_HEADERS: Record<string, string> = {
  "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  accept: "text/csv,text/plain,text/html;q=0.9,*/*;q=0.8",
  "accept-language": "en-US,en;q=0.9",
};

// Error text that is safe to log: never includes the address.
export function errorCode(err: unknown): string {
  if (err instanceof HttpError) return `http_${err.status}`;
  return err instanceof Error ? err.message.slice(0, 60) : "unknown";
}
