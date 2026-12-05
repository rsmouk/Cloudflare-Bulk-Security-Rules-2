import type {
  AuthCredentials,
  BulkApplyResult,
  CfZone,
  CustomRule,
  RuleInput,
} from "./cloudflare/types";

function authHeaders(auth: AuthCredentials): HeadersInit {
  if (auth.mode === "global") {
    return {
      "Content-Type": "application/json",
      "x-cf-auth-mode": "global",
      "x-cf-email": auth.email || "",
      "x-cf-api-key": auth.apiKey || "",
    };
  }

  return {
    "Content-Type": "application/json",
    "x-cf-auth-mode": "token",
    Authorization: `Bearer ${auth.token}`,
  };
}

async function api<T>(
  path: string,
  auth: AuthCredentials,
  body?: unknown,
): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: authHeaders(auth),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  if (!res.ok || data.success === false) {
    throw new Error(data.error || data.message || `فشل الطلب (${res.status})`);
  }
  return data as T;
}

export async function fetchZones(auth: AuthCredentials) {
  return api<{ success: true; zones: CfZone[] }>("/api/zones", auth);
}

export async function fetchZoneRules(auth: AuthCredentials, zoneId: string) {
  return api<{
    success: true;
    rulesetId: string | null;
    rules: CustomRule[];
  }>(`/api/zones/${zoneId}/rules`, auth);
}

export async function createZoneRule(
  auth: AuthCredentials,
  zoneId: string,
  rule: RuleInput,
) {
  return api<{ success: true; ruleId?: string; rulesetId: string }>(
    `/api/zones/${zoneId}/rules/create`,
    auth,
    rule,
  );
}

export async function deleteZoneRule(
  auth: AuthCredentials,
  zoneId: string,
  rulesetId: string,
  ruleId: string,
) {
  return api<{ success: true }>(`/api/zones/${zoneId}/rules/delete`, auth, {
    rulesetId,
    ruleId,
  });
}

export async function bulkApplyRule(
  auth: AuthCredentials,
  zoneIds: string[],
  rule: RuleInput,
  zoneNames?: Record<string, string>,
) {
  return api<{ success: true; results: BulkApplyResult[] }>(
    "/api/bulk/apply",
    auth,
    { zoneIds, rule, zoneNames },
  );
}
