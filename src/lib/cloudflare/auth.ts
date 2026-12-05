import type { AuthCredentials } from "./types";

export function parseAuthFromHeaders(headers: Headers): AuthCredentials | null {
  const mode = headers.get("x-cf-auth-mode") || "token";

  if (mode === "global") {
    const email = headers.get("x-cf-email")?.trim();
    const apiKey = headers.get("x-cf-api-key")?.trim();
    if (!email || !apiKey) return null;
    return { mode: "global", email, apiKey };
  }

  const auth = headers.get("authorization");
  if (!auth) return null;

  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;

  return { mode: "token", token };
}

export function buildCfHeaders(auth: AuthCredentials): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (auth.mode === "global") {
    headers["X-Auth-Email"] = auth.email!;
    headers["X-Auth-Key"] = auth.apiKey!;
  } else {
    headers["Authorization"] = `Bearer ${auth.token}`;
  }

  return headers;
}

export function authErrorResponse() {
  return Response.json(
    {
      success: false,
      error:
        "مفاتيح المصادقة مفقودة. أرسل Authorization Bearer أو Email + API Key.",
    },
    { status: 401 },
  );
}
