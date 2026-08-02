import { cookies } from 'next/headers';

// eslint-disable-next-line turbo/no-undeclared-env-vars
const API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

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
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(sessionToken && {
        Cookie: `email_marketing_session=${sessionToken}`,
      }),
    },
  };

  if (options.body) {
    if (options.body instanceof FormData) {
      fetchOptions.body = options.body;
    } else {
      fetchOptions.body = JSON.stringify(options.body);
    }
  }

  // Configure caching strategy
  if (options.cache) {
    fetchOptions.cache = options.cache;
  } else if (options.revalidate !== undefined || options.tags) {
    (fetchOptions as Record<string, unknown>).next = {
      ...(options.revalidate !== undefined && {
        revalidate: options.revalidate,
      }),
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
