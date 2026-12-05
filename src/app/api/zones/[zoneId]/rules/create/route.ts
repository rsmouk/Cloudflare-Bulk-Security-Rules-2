import { authErrorResponse, parseAuthFromHeaders } from "@/lib/cloudflare/auth";
import { createCustomRule } from "@/lib/cloudflare/client";
import type { RuleInput } from "@/lib/cloudflare/types";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ zoneId: string }> },
) {
  const auth = parseAuthFromHeaders(request.headers);
  if (!auth) return authErrorResponse();

  const { zoneId } = await params;

  try {
    const body = (await request.json()) as RuleInput;
    if (!body.expression?.trim() || !body.action) {
      return Response.json(
        { success: false, error: "التعبير والإجراء مطلوبان" },
        { status: 400 },
      );
    }

    const result = await createCustomRule(auth, zoneId, {
      description: body.description?.trim() || "Bulk rule",
      expression: body.expression.trim(),
      action: body.action,
    });

    return Response.json({ success: true, ...result });
  } catch (e) {
    const err = e as Error;
    return Response.json(
      { success: false, error: err.message || "فشل إنشاء القاعدة" },
      { status: 400 },
    );
  }
}
