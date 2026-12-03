import { afterEach, describe, expect, it, vi } from "vitest";
import { askGroq, DEFAULT_GROQ_MODEL } from "@/lib/groq.server";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Groq interview AI", () => {
  it("sends instructions and prompts directly to Groq using JSON object mode", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: "{\"questions\":[]}" } }],
    }), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(askGroq("test-key", "Be an interviewer.", "Write questions.", undefined)).resolves.toBe("{\"questions\":[]}");

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, request] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(request.method).toBe("POST");
    expect(request.headers).toEqual({ Authorization: "Bearer test-key", "Content-Type": "application/json" });
    const payload = JSON.parse(String(request.body)) as {
      model: string;
      messages: Array<{ role: string; content: string }>;
      response_format: { type: string };
    };
    expect(payload.model).toBe(DEFAULT_GROQ_MODEL);
    expect(payload.response_format).toEqual({ type: "json_object" });
    expect(payload.messages).toEqual([
      { role: "system", content: "Be an interviewer." },
      { role: "user", content: "Write questions.\n\nReturn JSON only." },
    ]);
  });

  it("uses a configured Groq model instead of the default", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: "{}" } }],
    }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await askGroq("test-key", "Coach", "Review", "openai/gpt-oss-120b");

    const [, request] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(request.body)).model).toBe("openai/gpt-oss-120b");
  });

  it("surfaces Groq's status and error detail for server-side logging", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Invalid API key", { status: 401 })));
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(askGroq("bad-key", "Coach", "Review", undefined)).rejects.toThrow("Groq request failed [401]: Invalid API key");
    expect(errorLog).toHaveBeenCalledWith("Groq request failed [401]: Invalid API key");
    errorLog.mockRestore();
  });

  it("rejects a successful response with no text instead of saving blank output", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [] }), { status: 200 })));

    await expect(askGroq("test-key", "Coach", "Review", undefined)).rejects.toThrow("Groq returned no interview content.");
  });
});
