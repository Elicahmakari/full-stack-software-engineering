
let accessToken: string | null = null;

let refreshPromise: Promise<string | null> | null = null;

export function setApiAccessToken(token: string | null) {
  accessToken = token;
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch("/api/auth/refresh", {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        accessToken = null;
        return null;
      }

      const data = await response.json();

      if (!data.accessToken) {
        accessToken = null;
        return null;
      }

      accessToken = data.accessToken;

      return accessToken;
    } catch {
      accessToken = null;
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiFetch(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  const makeRequest = (token: string | null) => {
    const headers = new Headers(options.headers);

    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    } else {
      headers.delete("Authorization");
    }

    return fetch(url, {
      ...options,
      headers,
      credentials: "include",
    });
  };

  let response = await makeRequest(accessToken);

  // Return immediately unless the access token has expired.
  if (response.status !== 401) {
    return response;
  }

  // All simultaneous failed requests share one refresh operation.
  const newToken = await refreshAccessToken();

  if (!newToken) {
    return response;
  }

  // Retry the original request only once.
  response = await makeRequest(newToken);

  return response;
}

/**
 * Extracts a readable error from an API response.
 * The response remains available for other consumers.
 */
export async function getApiErrorMessage(
  response: Response,
  fallback = "Something went wrong. Please try again.",
): Promise<string> {
  try {
    const data = await response.clone().json();

    if (Array.isArray(data?.message)) {
      return data.message.join(", ");
    }

    if (typeof data?.message === "string") {
      return data.message;
    }

    if (typeof data?.error === "string") {
      return data.error;
    }
  } catch {
    try {
      const message = await response.clone().text();

      if (message.trim()) {
        return message.trim();
      }
    } catch {
      // Use the fallback below.
    }
  }

  return fallback;
}
