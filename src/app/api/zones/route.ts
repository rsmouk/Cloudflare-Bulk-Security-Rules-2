import { authErrorResponse, parseAuthFromHeaders } from "@/lib/cloudflare/auth";
import { listAllZones } from "@/lib/cloudflare/client";

export async function POST(request: Request) {
  const auth = parseAuthFromHeaders(request.headers);
  if (!auth) return authErrorResponse();

  try {
    const zones = await listAllZones(auth);
    return Response.json({ success: true, zones });
  } catch (e) {
    const err = e as Error;
    return Response.json(
      { success: false, error: err.message || "فشل جلب المواقع" },
      { status: 400 },
    );
  }
}
