/**
 * Base HTTP client. All API modules go through apiFetch.
 *
 * @author Krutik Raythatha
 */

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: string,
  ) {
    super(`API error ${status}: ${body}`);
    this.name = 'ApiRequestError';
  }
}

export async function apiFetch<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });

  if (!res.ok) {
    const text = await res.text();
    let message: string;
    try {
      message = (JSON.parse(text) as { error: string }).error ?? text;
    } catch {
      message = text;
    }
    throw new ApiRequestError(res.status, message);
  }

  return res.json() as Promise<T>;
}
