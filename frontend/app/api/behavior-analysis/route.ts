const BACKEND_URL =
  process.env.BEHAVIOR_API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://127.0.0.1:8000/api/v1";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const incoming = await request.formData();
    const file = incoming.get("file");
    if (!(file instanceof File)) {
      return Response.json({ detail: "Camera frame required" }, { status: 422 });
    }

    const body = new FormData();
    body.append("file", file, "behavior-frame.jpg");
    const response = await fetch(`${BACKEND_URL}/behavior-analysis/frame`, {
      method: "POST",
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
    return new Response(await response.text(), {
      status: response.status,
      headers: { "content-type": response.headers.get("content-type") ?? "application/json" },
    });
  } catch (error) {
    return Response.json(
      { detail: error instanceof Error ? error.message : "Behavior analysis unavailable" },
      { status: 502 },
    );
  }
}
