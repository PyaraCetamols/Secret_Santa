import { fetchAuthSession } from 'aws-amplify/auth';
import { ensureAmplifyConfigured, getApiEndpoint } from './amplifyConfig';

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  auth?: boolean;
}

export async function getOptionalIdToken(): Promise<string | null> {
  ensureAmplifyConfigured();
  try {
    const session = await fetchAuthSession();
    return session.tokens?.idToken?.toString() ?? null;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  ensureAmplifyConfigured();
  const baseUrl = getApiEndpoint();
  const method = options.method ?? 'GET';
  const requireAuth = options.auth ?? true;

  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (requireAuth) {
    const token = await getOptionalIdToken();
    if (!token) {
      throw new Error('Authentication required. Please sign in to continue.');
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error('Network error: unable to reach the Secret Santa backend service.');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const errPayload = parsed as { message?: string; code?: string } | null;
    throw new Error(
      errPayload?.message || `Request failed with status ${response.status}.`
    );
  }

  return parsed as T;
}
