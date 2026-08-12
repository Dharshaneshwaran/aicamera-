const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api/v1";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const incoming = await request.formData();
    const file = incoming.get("file");
    if (!(file instanceof File)) return Response.json({ detail: "Camera frame required" }, { status: 422 });
    const body = new FormData();
    body.append("file", file, file.name || "eye-frame.jpg");
    const response = await fetch(`${BACKEND_URL}/eye-analysis/frame`, { method: "POST", body, cache: "no-store", signal: AbortSignal.timeout(10000) });
    const text = await response.text();
    return new Response(text, { status: response.status, headers: { "content-type": "application/json" } });
  } catch (error) {
    return Response.json({ detail: error instanceof Error ? error.message : "Eye analysis unavailable" }, { status: 502 });
  }
}
