/**
 * Minimal LiteAPI (Nuitée) client for the direct-booking pilot.
 *
 * The API key is read from LITEAPI_API_KEY on the server only. It is never
 * sent to the browser. When the key is missing, every call throws
 * LiteApiNotConfiguredError and the pages render a "coming soon" state.
 *
 * Docs: https://docs.nuitee.com (search, prebook, book, bookings).
 */

const DATA_BASE = "https://api.liteapi.travel/v3.0";
const BOOK_BASE = "https://book.liteapi.travel/v3.0";

export class LiteApiNotConfiguredError extends Error {
  constructor() {
    super("LITEAPI_API_KEY is not set");
    this.name = "LiteApiNotConfiguredError";
  }
}

export class LiteApiError extends Error {
  status: number;
  code?: number | string;
  constructor(message: string, status: number, code?: number | string) {
    super(message);
    this.name = "LiteApiError";
    this.status = status;
    this.code = code;
  }
}

function apiKey(): string {
  const key = process.env.LITEAPI_API_KEY?.trim();
  if (!key) throw new LiteApiNotConfiguredError();
  return key;
}

export function isLiteApiConfigured(): boolean {
  return Boolean(process.env.LITEAPI_API_KEY?.trim());
}

/** Sandbox keys start with "sand_". Anything else is treated as live. */
export function liteApiMode(): "sandbox" | "live" | "off" {
  const key = process.env.LITEAPI_API_KEY?.trim();
  if (!key) return "off";
  return key.startsWith("sand_") ? "sandbox" : "live";
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT";
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  /** Seconds to cache a GET in the Next.js data cache. Omit for no cache. */
  revalidate?: number;
}

async function request<T>(base: string, path: string, opts: RequestOptions = {}): Promise<T> {
  const url = new URL(base + path);
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }

  const init: RequestInit & { next?: { revalidate: number } } = {
    method: opts.method ?? "GET",
    headers: {
      "X-API-Key": apiKey(),
      accept: "application/json",
      ...(opts.body !== undefined ? { "content-type": "application/json" } : {}),
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  };
  if (opts.revalidate !== undefined) {
    init.next = { revalidate: opts.revalidate };
  } else {
    init.cache = "no-store";
  }

  const res = await fetch(url, init);
  const text = await res.text();
  let json: unknown = undefined;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    // fall through with raw text
  }

  if (!res.ok) {
    const err = (json as { error?: { message?: string; code?: number | string } } | undefined)?.error;
    throw new LiteApiError(err?.message || `LiteAPI ${res.status}`, res.status, err?.code);
  }
  return json as T;
}

export function dataApi<T>(path: string, opts?: RequestOptions) {
  return request<T>(DATA_BASE, path, opts);
}

export function bookApi<T>(path: string, opts?: RequestOptions) {
  return request<T>(BOOK_BASE, path, opts);
}
