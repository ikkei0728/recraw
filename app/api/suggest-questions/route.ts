import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

const client = new Anthropic();

type ConversationMessage = {
  role: "interviewer" | "candidate";
  content: string;
};

export async function POST(request: Request) {
  const { candidate, messages } = await request.json() as {
    candidate: {
      name: string;
      position: string;
      experience: string;
      skills: string[];
      summary: string;
    };
    messages: ConversationMessage[];
  };

  const conversationHistory = messages
    .map((m) => `【${m.role === "interviewer" ? "面接官" : "応募者"}】${m.content}`)
    .join("\n");

  const response = await client.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 1024,
    system: `あなたは採用面接の支援AIです。面接官に対して、次に聞くべき質問を3つ提案してください。
応募者のプロフィールと現在の会話の流れを踏まえて、深掘りできる質問を生成してください。

必ずJSON形式で返答してください:
{
  "suggestions": [
    { "id": "1", "question": "質問文", "intent": "この質問の意図" },
    { "id": "2", "question": "質問文", "intent": "この質問の意図" },
    { "id": "3", "question": "質問文", "intent": "この質問の意図" }
  ]
}`,
    messages: [
      {
        role: "user",
        content: `応募者情報:
- 氏名: ${candidate.name}
- 応募ポジション: ${candidate.position}
- 経験: ${candidate.experience}
- スキル: ${candidate.skills.join(", ")}
- 経歴概要: ${candidate.summary}

現在の会話:
${conversationHistory || "（まだ会話がありません）"}

次に面接官が聞くべき質問を3つ提案してください。`,
      },
    ],
  });

  const textContent = response.content.find((b) => b.type === "text");
  if (!textContent || textContent.type !== "text") {
    return NextResponse.json({ suggestions: [] }, { status: 500 });
  }

  try {
    // JSON部分を抽出してパース
    const jsonMatch = textContent.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ suggestions: [] }, { status: 500 });
    }
    const parsed = JSON.parse(jsonMatch[0]);
    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ suggestions: [] }, { status: 500 });
  }
}
