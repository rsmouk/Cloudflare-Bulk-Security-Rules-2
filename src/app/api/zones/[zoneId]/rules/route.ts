import { authErrorResponse, parseAuthFromHeaders } from "@/lib/cloudflare/auth";
import { getCustomRules } from "@/lib/cloudflare/client";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ zoneId: string }> },
) {
  const auth = parseAuthFromHeaders(request.headers);
  if (!auth) return authErrorResponse();

  const { zoneId } = await params;

  try {
    const { rulesetId, rules } = await getCustomRules(auth, zoneId);
    return Response.json({ success: true, rulesetId, rules });
  } catch (e) {
    const err = e as Error;
    return Response.json(
      { success: false, error: err.message || "فشل جلب القواعد" },
      { status: 400 },
    );
  }
}
