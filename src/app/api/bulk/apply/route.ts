import { authErrorResponse, parseAuthFromHeaders } from "@/lib/cloudflare/auth";
import { createCustomRule } from "@/lib/cloudflare/client";
import type { BulkApplyResult, RuleInput } from "@/lib/cloudflare/types";

export async function POST(request: Request) {
  const auth = parseAuthFromHeaders(request.headers);
  if (!auth) return authErrorResponse();

  try {
    const body = (await request.json()) as {
      zoneIds: string[];
      rule: RuleInput;
      zoneNames?: Record<string, string>;
    };

    if (!Array.isArray(body.zoneIds) || body.zoneIds.length === 0) {
      return Response.json(
        { success: false, error: "اختر موقعاً واحداً على الأقل" },
        { status: 400 },
      );
    }

    if (!body.rule?.expression?.trim() || !body.rule?.action) {
      return Response.json(
        { success: false, error: "التعبير والإجراء مطلوبان" },
        { status: 400 },
      );
    }

    const rule: RuleInput = {
      description: body.rule.description?.trim() || "Bulk rule",
      expression: body.rule.expression.trim(),
      action: body.rule.action,
    };

    const results: BulkApplyResult[] = [];

    for (const zoneId of body.zoneIds) {
      try {
        const created = await createCustomRule(auth, zoneId, rule);
        results.push({
          zoneId,
          zoneName: body.zoneNames?.[zoneId],
          success: true,
          ruleId: created.ruleId,
        });
      } catch (e) {
        const err = e as Error;
        results.push({
          zoneId,
          zoneName: body.zoneNames?.[zoneId],
          success: false,
          error: err.message || "فشل التطبيق",
        });
      }
    }

    return Response.json({ success: true, results });
  } catch (e) {
    const err = e as Error;
    return Response.json(
      { success: false, error: err.message || "فشل التطبيق الجماعي" },
      { status: 400 },
    );
  }
}
