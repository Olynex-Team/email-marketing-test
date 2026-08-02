import { cookies } from 'next/headers';

const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

/**
 * Server-side fetch utility for calling the NestJS API from Server Components.
 *
 * This function:
 * - Reads the session cookie from the incoming request via `next/headers`
 * - Forwards it to the NestJS backend for authentication
 * - Unwraps the standard `{ success, data }` API envelope
 * - Supports Next.js caching via `next.revalidate` and `next.tags`
 *
 * SECURITY: This runs exclusively on the server. The session token
 * is never exposed to the client bundle. Server-to-server calls
 * bypass CORS (browser-only mechanism), so cookie forwarding works
 * directly via the Cookie header.
 */
export async function serverFetch<T>(
  endpoint: string,
  options: {
    method?: string;
    body?: unknown;
    revalidate?: number | false;
    tags?: string[];
    cache?: RequestCache;
  } = {},
): Promise<T> {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get('email_marketing_session')?.value;

  const fetchOptions: RequestInit = {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(sessionToken && { Cookie: `email_marketing_session=${sessionToken}` }),
    },
  };

  if (options.body) {
    fetchOptions.body = JSON.stringify(options.body);
  }

  // Configure caching strategy
  if (options.cache) {
    fetchOptions.cache = options.cache;
  } else if (options.revalidate !== undefined || options.tags) {
    (fetchOptions as any).next = {
      ...(options.revalidate !== undefined && { revalidate: options.revalidate }),
      ...(options.tags && { tags: options.tags }),
    };
  }

  const res = await fetch(`${API_URL}${endpoint}`, fetchOptions);

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(
      errorBody.message || `API Error: ${res.status} ${res.statusText}`,
    );
  }

  const json = await res.json();

  // Unwrap the standard { success, data } envelope
  if (json && typeof json === 'object' && 'success' in json && 'data' in json) {
    return json.data as T;
  }

  return json as T;
}
