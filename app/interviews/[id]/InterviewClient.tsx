"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Message = {
  id: string;
  role: "interviewer" | "candidate";
  content: string;
  timestamp: Date;
};

type SuggestedQuestion = {
  id: string;
  question: string;
  intent: string;
};

type Candidate = {
  id: string;
  name: string;
  position: string;
  experience: string;
  skills: string[];
  summary: string;
};

const INITIAL_SUGGESTIONS: SuggestedQuestion[] = [
  { id: "1", question: "これまでのキャリアで最も達成感を感じた仕事は何ですか？", intent: "動機・価値観の把握" },
  { id: "2", question: "チームで困難な状況に直面したとき、どのように対処しましたか？", intent: "問題解決・協調性の確認" },
  { id: "3", question: "弊社に応募された理由を教えてください。", intent: "志望動機の確認" },
];

export default function InterviewClient({ candidate }: { candidate: Candidate }) {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputNote, setInputNote] = useState("");
  const [suggestions, setSuggestions] = useState<SuggestedQuestion[]>(INITIAL_SUGGESTIONS);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [overallNote, setOverallNote] = useState("");
  const [score, setScore] = useState<number | null>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setElapsedTime((t) => t + 1);
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const addMessage = (role: Message["role"], content: string) => {
    const msg: Message = {
      id: crypto.randomUUID(),
      role,
      content,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, msg]);
  };

  const handleUseSuggestion = (question: SuggestedQuestion) => {
    addMessage("interviewer", question.question);
    setSuggestions((prev) => prev.filter((s) => s.id !== question.id));
    // 使った後に新しい提案をAIから取得（Claude API連携後に実装）
    fetchNewSuggestions();
  };

  const fetchNewSuggestions = async () => {
    setIsLoadingSuggestions(true);
    try {
      const response = await fetch("/api/suggest-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidate,
          messages: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      if (response.ok) {
        const data = await response.json();
        setSuggestions(data.suggestions);
      }
    } catch {
      // API未実装時はデフォルトの提案を維持
    } finally {
      setIsLoadingSuggestions(false);
    }
  };

  const handleAddNote = () => {
    if (!inputNote.trim()) return;
    addMessage("candidate", inputNote.trim());
    setInputNote("");
  };

  const handleFinish = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    stopRecording();
    setIsFinished(true);
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsRecording(false);
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const SR = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;

    if (!SR) {
      alert("このブラウザは音声認識に対応していません。Chromeを使用してください。");
      return;
    }

    const recognition = new SR();
    recognition.lang = "ja-JP";
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalTranscript = "";

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    recognition.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += t;
        } else {
          interim = t;
        }
      }
      setInputNote(finalTranscript + interim);
    };

    recognition.onend = () => {
      if (finalTranscript.trim()) {
        addMessage("candidate", finalTranscript.trim());
        finalTranscript = "";
        setInputNote("");
      }
      // 手動停止でなければ再起動
      if (recognitionRef.current) {
        recognition.start();
      }
    };

    recognition.start();
    recognitionRef.current = recognition;
    setIsRecording(true);
  };

  if (isFinished) {
    return (
      <div className="p-8 max-w-2xl mx-auto">
        <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">面接完了</h2>
          <p className="text-gray-500 text-sm mb-6">面接記録を保存しました</p>

          <div className="text-left space-y-4 mb-8">
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">総合評価メモ</label>
              <textarea
                value={overallNote}
                onChange={(e) => setOverallNote(e.target.value)}
                placeholder="面接全体の印象・判断理由を記録してください..."
                className="w-full border border-gray-200 rounded-lg p-3 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                rows={4}
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">採用スコア（0〜100）</label>
              <input
                type="number"
                min={0}
                max={100}
                value={score ?? ""}
                onChange={(e) => setScore(Number(e.target.value))}
                placeholder="例: 75"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <Link
              href={`/candidates/${candidate.id}`}
              className="flex-1 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-lg hover:bg-gray-50 transition-colors text-center"
            >
              応募者詳細へ
            </Link>
            <button
              onClick={async () => {
                setIsSaving(true);
                await supabase.from("interviews").insert({
                  candidate_id: candidate.id,
                  messages: messages.map((m) => ({ role: m.role, content: m.content })),
                  overall_note: overallNote,
                  score,
                  elapsed_time: elapsedTime,
                });
                await supabase.from("candidates").update({
                  score,
                  status: "面接済み",
                }).eq("id", candidate.id);
                setIsSaving(false);
                router.push(`/candidates/${candidate.id}`);
              }}
              disabled={isSaving}
              className="flex-1 py-2.5 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-60"
            >
              {isSaving ? "保存中..." : "保存する"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* メインエリア（会話ログ） */}
      <div className="flex-1 flex flex-col">
        {/* ヘッダー */}
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <Link href={`/candidates/${candidate.id}`} className="text-gray-400 hover:text-gray-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <div className="w-9 h-9 bg-indigo-100 rounded-full flex items-center justify-center">
              <span className="text-sm font-bold text-indigo-700">{candidate.name[0]}</span>
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">{candidate.name}</p>
              <p className="text-xs text-gray-500">{candidate.position} · {candidate.experience}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              {formatTime(elapsedTime)}
            </div>
            <button
              onClick={toggleRecording}
              className={`flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg font-medium transition-colors ${
                isRecording
                  ? "bg-red-100 text-red-600"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <svg className="w-4 h-4" fill={isRecording ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
              {isRecording ? "録音中" : "録音開始"}
            </button>
            <button
              onClick={handleFinish}
              className="bg-indigo-600 text-white text-sm font-semibold px-4 py-1.5 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              面接終了
            </button>
          </div>
        </div>

        {/* メッセージエリア */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
          {messages.length === 0 && (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-3">
                  <svg className="w-6 h-6 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <p className="text-sm text-gray-400">右パネルの質問提案を使って面接を開始してください</p>
              </div>
            </div>
          )}
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === "interviewer" ? "" : "flex-row-reverse"}`}
            >
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                msg.role === "interviewer" ? "bg-indigo-100" : "bg-gray-100"
              }`}>
                <span className="text-xs font-bold text-gray-600">
                  {msg.role === "interviewer" ? "面" : "応"}
                </span>
              </div>
              <div className={`max-w-[70%] rounded-xl px-4 py-2.5 ${
                msg.role === "interviewer"
                  ? "bg-indigo-600 text-white"
                  : "bg-white border border-gray-200 text-gray-700"
              }`}>
                <p className="text-sm leading-relaxed">{msg.content}</p>
                <p className={`text-xs mt-1 ${msg.role === "interviewer" ? "text-indigo-200" : "text-gray-400"}`}>
                  {msg.timestamp.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* メモ入力 */}
        <div className="bg-white border-t border-gray-200 px-6 py-4 flex-shrink-0">
          <div className="flex gap-2">
            <input
              type="text"
              value={inputNote}
              onChange={(e) => setInputNote(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddNote()}
              placeholder="応募者の回答をメモする..."
              className="flex-1 border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              onClick={handleAddNote}
              disabled={!inputNote.trim()}
              className="bg-gray-900 text-white text-sm font-semibold px-4 py-2.5 rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-40"
            >
              記録
            </button>
          </div>
        </div>
      </div>

      {/* サイドパネル（AI質問提案） */}
      <div className="w-80 border-l border-gray-200 bg-white flex flex-col flex-shrink-0">
        <div className="px-5 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-indigo-600 rounded-md flex items-center justify-center">
              <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/>
              </svg>
            </div>
            <p className="text-sm font-bold text-gray-900">AI質問提案</p>
          </div>
          <p className="text-xs text-gray-500 mt-1">会話の流れに合わせて自動更新</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoadingSuggestions ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            suggestions.map((s) => (
              <div key={s.id} className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <p className="text-xs font-semibold text-indigo-600 mb-1">{s.intent}</p>
                <p className="text-sm text-gray-700 leading-relaxed">{s.question}</p>
                <button
                  onClick={() => handleUseSuggestion(s)}
                  className="mt-2 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  この質問を使う →
                </button>
              </div>
            ))
          )}
        </div>

        {/* 応募者情報サマリー */}
        <div className="p-4 border-t border-gray-200">
          <p className="text-xs font-semibold text-gray-500 mb-2">応募者サマリー</p>
          <div className="flex flex-wrap gap-1 mb-2">
            {candidate.skills.map((skill) => (
              <span key={skill} className="text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded">
                {skill}
              </span>
            ))}
          </div>
          <p className="text-xs text-gray-500 leading-relaxed">{candidate.summary}</p>
        </div>
      </div>
    </div>
  );
}
