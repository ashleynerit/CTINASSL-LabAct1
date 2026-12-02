const TAB_SESSION_KEY = "garden.tab-session";

function getTabSessionId() {
  let tabSessionId = window.sessionStorage.getItem(TAB_SESSION_KEY);
  if (!/^[a-f0-9]{32}$/.test(tabSessionId || "")) {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    tabSessionId = Array.from(bytes, (byte) =>
      byte.toString(16).padStart(2, "0")
    ).join("");
    window.sessionStorage.setItem(TAB_SESSION_KEY, tabSessionId);
  }
  return tabSessionId;
}

export async function apiRequest(path, options = {}) {
  const headers = {
    ...options.headers,
    "X-Tab-Session": getTabSessionId()
  };
  let body = options.body;

  const isBinaryBody =
    typeof Blob !== "undefined" && body instanceof Blob;
  if (body !== undefined && typeof body !== "string" && !isBinaryBody) {
    body = JSON.stringify(body);
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(path, {
    ...options,
    body,
    headers,
    credentials: "same-origin"
  });

  if (response.status === 204) {
    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}.`);
    }
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    const text = await response.text();
    throw new Error(
      response.ok
        ? "The server returned an unexpected response."
        : text || `Request failed with status ${response.status}.`
    );
  }

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || `Request failed with status ${response.status}.`);
  }
  return result;
}
