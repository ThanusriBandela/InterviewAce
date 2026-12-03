export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

const GROQ_CHAT_COMPLETIONS_URL = "https://api.groq.com/openai/v1/chat/completions";

type GroqChatCompletion = {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
};

export async function askGroq(
  apiKey: string,
  instructions: string,
  prompt: string,
  model: string | undefined = DEFAULT_GROQ_MODEL,
): Promise<string> {
  const response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: instructions },
        { role: "user", content: `${prompt}\n\nReturn JSON only.` },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    }),
  });

  const body = await response.text();
  if (!response.ok) {
    console.error(`Groq request failed [${response.status}]: ${body}`);
    throw new Error(`Groq request failed [${response.status}]: ${body}`);
  }

  let completion: GroqChatCompletion;
  try {
    completion = JSON.parse(body) as GroqChatCompletion;
  } catch {
    throw new Error("Groq returned an unreadable response.");
  }

  const content = completion.choices?.[0]?.message?.content;
  if (!content) throw new Error("Groq returned no interview content.");
  return content;
}
