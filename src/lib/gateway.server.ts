const BASE = "https://ai.gateway.lovable.dev/v1";

export class GatewayError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function key() {
  const k = process.env["LOVABLE_API_KEY"];
  if (!k) throw new GatewayError(401, "AI is not configured for this app.");
  return k;
}

function friendly(status: number, body: string) {
  if (status === 402)
    return "The AI workspace is out of credits. Add credits to continue.";
  if (status === 429) return "The AI is busy right now. Please try again in a moment.";
  if (status === 403) return "AI access is blocked for this workspace.";
  if (status >= 500) return "The AI service hiccuped. Please retry.";
  return body.slice(0, 300) || "The AI request failed.";
}

export async function chat(opts: {
  system: string;
  user: string;
  model?: string;
  json?: boolean;
  maxTokens?: number;
}): Promise<string> {
  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Lovable-API-Key": key(),
      "X-Lovable-AIG-SDK": "fetch",
    },
    body: JSON.stringify({
      model: opts.model ?? "google/gemini-3.7-flash",
      messages: [
        { role: "system", content: opts.system },
        { role: "user", content: opts.user },
      ],
      ...(opts.json ? { response_format: { type: "json_object" } } : {}),
    }),
  });
  if (!res.ok) {
    throw new GatewayError(res.status, friendly(res.status, await res.text()));
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return data.choices?.[0]?.message?.content ?? "";
}

export function parseJson<T>(raw: string): T {
  let s = raw.trim();
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) s = fence[1]!.trim();
  const start = s.search(/[[{]/);
  if (start > 0) s = s.slice(start);
  const lastObj = Math.max(s.lastIndexOf("}"), s.lastIndexOf("]"));
  if (lastObj >= 0) s = s.slice(0, lastObj + 1);
  return JSON.parse(s) as T;
}

export async function embed(inputs: string[]): Promise<number[][]> {
  const res = await fetch(`${BASE}/embeddings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Lovable-API-Key": key(),
      "X-Lovable-AIG-SDK": "fetch",
    },
    body: JSON.stringify({
      model: "openai/text-embedding-3-small",
      input: inputs,
    }),
  });
  if (!res.ok) {
    throw new GatewayError(res.status, friendly(res.status, await res.text()));
  }
  const data = (await res.json()) as {
    data: { index: number; embedding: number[] }[];
  };
  return data.data
    .slice()
    .sort((a, b) => a.index - b.index)
    .map((d) => d.embedding);
}
