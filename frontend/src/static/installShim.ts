/**
 * Routes the app's `/api/...` calls to the in-browser API (static/local/server.ts) instead of the
 * network. Only `/api/` URLs are intercepted; every other request goes through untouched.
 */
import { handleApi } from "./local/server";

export function installApiShim(): void {
  const realFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.pathname + input.search : input.url;
    if (url.startsWith("/api/")) {
      const method = (init?.method ?? (typeof input === "object" && "method" in input ? input.method : "GET")).toUpperCase();
      const body = typeof init?.body === "string" ? init.body : null;
      return handleApi(method, url.slice(4), body);
    }
    return realFetch(input, init);
  };
}
