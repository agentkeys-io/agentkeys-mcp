/**
 * Minimal HTTP client for the AgentKeys API.
 * Handles API key auth and base URL configuration.
 */

export interface AgentKeysClientConfig {
  apiKey: string;
  baseUrl: string;
  proxyUrl: string;
}

export class AgentKeysClient {
  constructor(private config: AgentKeysClientConfig) {}

  private get headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.config.apiKey}`,
      "Content-Type": "application/json",
    };
  }

  async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.config.baseUrl}${path}`;
    const res = await fetch(url, {
      ...options,
      headers: {
        ...this.headers,
        ...(options.headers as Record<string, string>),
      },
    });

    if (!res.ok) {
      let message = `HTTP ${res.status}: ${res.statusText}`;
      try {
        const err = await res.json() as { error?: string };
        if (err.error) message = err.error;
      } catch {
        // ignore parse error
      }
      throw new Error(message);
    }

    // 204 No Content
    if (res.status === 204) return {} as T;
    return res.json() as Promise<T>;
  }

  get<T>(path: string) {
    return this.request<T>(path, { method: "GET" });
  }

  post<T>(path: string, body: unknown) {
    return this.request<T>(path, {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  delete<T>(path: string) {
    return this.request<T>(path, { method: "DELETE" });
  }

  /** Make a request through the AgentKeys proxy using a proxy token */
  async proxyRequest(options: {
    proxyToken: string;
    url: string;
    method?: string;
    headers?: Record<string, string>;
    body?: unknown;
  }) {
    const method = options.method ?? "GET";
    const res = await fetch(`${this.config.proxyUrl}/v1/proxy`, {
      method,
      headers: {
        Authorization: `Bearer ${options.proxyToken}`,
        "X-Target-Url": options.url,
        "X-Target-Method": method,
        "Content-Type": "application/json",
        ...(options.headers ?? {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    const text = await res.text();
    return { status: res.status, ok: res.ok, body: text };
  }
}
