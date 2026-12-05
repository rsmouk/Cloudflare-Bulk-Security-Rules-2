import { authErrorResponse, parseAuthFromHeaders } from "@/lib/cloudflare/auth";
import { deleteCustomRule } from "@/lib/cloudflare/client";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ zoneId: string }> },
) {
  const auth = parseAuthFromHeaders(request.headers);
  if (!auth) return authErrorResponse();

  const { zoneId } = await params;

  try {
    const body = (await request.json()) as {
      rulesetId?: string;
      ruleId?: string;
    };

    if (!body.rulesetId || !body.ruleId) {
      return Response.json(
        { success: false, error: "rulesetId و ruleId مطلوبان" },
        { status: 400 },
      );
    }

    await deleteCustomRule(auth, zoneId, body.rulesetId, body.ruleId);
    return Response.json({ success: true });
  } catch (e) {
    const err = e as Error;
    return Response.json(
      { success: false, error: err.message || "فشل حذف القاعدة" },
      { status: 400 },
    );
  }
}
