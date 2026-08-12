const LOCATE_API_URL = process.env.LOCATE_API_URL ?? "http://127.0.0.1:8001";

export const runtime = "nodejs";
export const maxDuration = 300;

async function readResponse(response: Response) {
  const body = await response.text();
  if (!body) return {};
  try {
    return JSON.parse(body);
  } catch {
    return { detail: body.slice(0, 500) };
  }
}

export async function GET() {
  try {
    const response = await fetch(`${LOCATE_API_URL}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const data = await readResponse(response);
    return Response.json(data, { status: response.status });
  } catch {
    return Response.json(
      { status: "offline", detail: `LocateAnything is unavailable at ${LOCATE_API_URL}` },
      { status: 503 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const incoming = await request.formData();
    const image = incoming.get("file");
    const prompt = incoming.get("prompt");

    if (!(image instanceof File) || typeof prompt !== "string" || !prompt.trim()) {
      return Response.json({ detail: "A camera frame and prompt are required" }, { status: 422 });
    }

    const payload = new FormData();
    payload.append("file", image, image.name || "camera-frame.jpg");
    payload.append("prompt", prompt.trim());

    const response = await fetch(`${LOCATE_API_URL}/locate/image`, {
      method: "POST",
      body: payload,
      cache: "no-store",
      signal: AbortSignal.timeout(300_000),
    });
    const data = await readResponse(response);
    return Response.json(data, { status: response.status });
  } catch (error) {
    const detail = error instanceof Error ? error.message : "LocateAnything request failed";
    return Response.json({ detail }, { status: 502 });
  }
}
