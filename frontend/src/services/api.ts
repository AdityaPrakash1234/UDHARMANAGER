const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:5000/api";

const TOKEN_STORAGE_KEY = "udharmanager_token";

export class ApiClientError extends Error {
  status: number;
  code: string;
  field?: string;

  constructor(message: string, status: number, code = "ERROR", field?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.field = field;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
}

interface RequestOptions extends RequestInit {
  auth?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<{ data: T; message?: string; meta?: Record<string, unknown> }> {
  const { auth = true, headers: customHeaders, ...rest } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(customHeaders as Record<string, string>),
  };

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiClientError(
      "Unable to reach the server. Please verify the backend is running.",
      0,
      "NETWORK_ERROR"
    );
  }

  const json = await response.json().catch(() => null);

  if (!response.ok || !json?.success) {
    const errObj = json?.error;
    throw new ApiClientError(
      errObj?.message || "Something went wrong. Please try again.",
      response.status,
      errObj?.code || "API_ERROR",
      errObj?.details?.field
    );
  }

  return {
    data: json.data as T,
    message: json.message,
    meta: json.meta,
  };
}
