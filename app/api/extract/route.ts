import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  const { mode, input, imageBase64, imageMime } = await req.json();

  try {
    let result: { title: string; tags: string[]; source_type: string };

    if (mode === "image" && imageBase64) {
      const msg = await client.messages.create({
        model: "claude-sonnet-4-5",
        max_tokens: 300,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: imageMime || "image/jpeg",
                  data: imageBase64,
                },
              },
              {
                type: "text",
                text: `Describe the key insight or information in this image in one sentence (max 15 words). Then suggest 2-3 tags. Respond ONLY as JSON: {"title": "...", "tags": [...], "source_type": "image"}`,
              },
            ],
          },
        ],
      });
      const text = msg.content[0].type === "text" ? msg.content[0].text : "";
      result = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] || "{}");
    } else {
      const prompt = `You are extracting the core insight from content a user just captured.

Input type: ${mode}
Content: ${input}

Respond ONLY with valid JSON:
{
  "title": "one-line core insight, max 15 words, no trailing punctuation",
  "tags": ["tag1", "tag2"],
  "source_type": "${mode}"
}

Tags must be 2–3 lowercase single words or very short phrases.`;

      const msg = await client.messages.create({
        model: "claude-sonnet-4-5",
        max_tokens: 300,
        messages: [{ role: "user", content: prompt }],
      });
      const text = msg.content[0].type === "text" ? msg.content[0].text : "";
      result = JSON.parse(text.match(/\{[\s\S]*\}/)?.[0] || "{}");
    }

    return NextResponse.json(result);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Extraction failed" }, { status: 500 });
  }
}
