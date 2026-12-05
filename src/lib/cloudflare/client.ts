import { buildCfHeaders } from "./auth";
import type {
  AuthCredentials,
  CfApiResponse,
  CfZone,
  CustomRule,
  RuleInput,
} from "./types";

const CF_API = "https://api.cloudflare.com/client/v4";
const PHASE = "http_request_firewall_custom";

async function cfFetch<T>(
  auth: AuthCredentials,
  path: string,
  init?: RequestInit,
): Promise<CfApiResponse<T>> {
  const res = await fetch(`${CF_API}${path}`, {
    ...init,
    headers: {
      ...buildCfHeaders(auth),
      ...(init?.headers || {}),
    },
  });

  const data = (await res.json()) as CfApiResponse<T>;

  if (!res.ok || !data.success) {
    const msg =
      data.errors?.map((e) => e.message).join("; ") ||
      `HTTP ${res.status}`;
    const err = new Error(msg) as Error & { status: number; data: unknown };
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export async function listAllZones(auth: AuthCredentials): Promise<CfZone[]> {
  const zones: CfZone[] = [];
  let page = 1;
  let totalPages = 1;

  do {
    const data = await cfFetch<CfZone[]>(
      auth,
      `/zones?page=${page}&per_page=50&order=name&direction=asc`,
    );
    zones.push(...(data.result || []));
    totalPages = data.result_info?.total_pages || 1;
    page += 1;
  } while (page <= totalPages);

  return zones;
}

interface RulesetResult {
  id: string;
  name?: string;
  description?: string;
  kind?: string;
  phase?: string;
  rules?: CustomRule[];
}

export async function getCustomRules(
  auth: AuthCredentials,
  zoneId: string,
): Promise<{ rulesetId: string | null; rules: CustomRule[] }> {
  try {
    const data = await cfFetch<RulesetResult>(
      auth,
      `/zones/${zoneId}/rulesets/phases/${PHASE}/entrypoint`,
    );
    const rules = (data.result?.rules || []).filter(
      (r) => r.action !== "execute",
    );
    return { rulesetId: data.result.id, rules };
  } catch (e) {
    const err = e as Error & { status?: number };
    if (err.status === 404) {
      return { rulesetId: null, rules: [] };
    }
    throw e;
  }
}

export async function createCustomRule(
  auth: AuthCredentials,
  zoneId: string,
  rule: RuleInput,
): Promise<{ ruleId?: string; rulesetId: string }> {
  const payload = {
    description: rule.description,
    expression: rule.expression,
    action: rule.action,
  };

  try {
    const existing = await cfFetch<RulesetResult>(
      auth,
      `/zones/${zoneId}/rulesets/phases/${PHASE}/entrypoint`,
    );
    const rulesetId = existing.result.id;

    const created = await cfFetch<RulesetResult>(
      auth,
      `/zones/${zoneId}/rulesets/${rulesetId}/rules`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
    );

    const newRule = created.result?.rules?.find(
      (r) =>
        r.description === rule.description &&
        r.expression === rule.expression &&
        r.action === rule.action,
    );

    return { rulesetId, ruleId: newRule?.id };
  } catch (e) {
    const err = e as Error & { status?: number };
    if (err.status !== 404) throw e;

    const created = await cfFetch<RulesetResult>(
      auth,
      `/zones/${zoneId}/rulesets`,
      {
        method: "POST",
        body: JSON.stringify({
          name: "default",
          kind: "zone",
          phase: PHASE,
          rules: [payload],
        }),
      },
    );

    return {
      rulesetId: created.result.id,
      ruleId: created.result.rules?.[0]?.id,
    };
  }
}

export async function deleteCustomRule(
  auth: AuthCredentials,
  zoneId: string,
  rulesetId: string,
  ruleId: string,
): Promise<void> {
  await cfFetch(
    auth,
    `/zones/${zoneId}/rulesets/${rulesetId}/rules/${ruleId}`,
    { method: "DELETE" },
  );
}
