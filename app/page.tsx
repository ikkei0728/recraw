import Link from "next/link";
import { supabase } from "@/lib/supabase";

const statusStyles: Record<string, string> = {
  "面接待ち": "bg-yellow-100 text-yellow-700",
  "面接済み": "bg-blue-100 text-blue-700",
  "書類審査中": "bg-gray-100 text-gray-600",
  "採用決定": "bg-green-100 text-green-700",
  "不採用": "bg-red-100 text-red-600",
};

export default async function DashboardPage() {
  const [{ data: allCandidates }, { data: recentCandidates }, { data: interviews }] = await Promise.all([
    supabase.from("candidates").select("id, status, score"),
    supabase.from("candidates").select("id, name, position, status, score, applied_at").order("created_at", { ascending: false }).limit(4),
    supabase.from("interviews").select("id"),
  ]);

  const candidates = allCandidates ?? [];
  const scored = candidates.filter((c) => c.score !== null);
  const avgScore = scored.length > 0
    ? Math.round(scored.reduce((s, c) => s + c.score, 0) / scored.length)
    : 0;

  const phaseCounts = {
    "書類審査中": candidates.filter((c) => c.status === "書類審査中").length,
    "面接待ち": candidates.filter((c) => c.status === "面接待ち").length,
    "面接済み": candidates.filter((c) => c.status === "面接済み").length,
    "採用決定": candidates.filter((c) => c.status === "採用決定").length,
  };

  const stats = [
    { label: "応募者数", value: String(candidates.length), },
    { label: "面接実施数", value: String(interviews?.length ?? 0) },
    { label: "採用決定", value: String(phaseCounts["採用決定"]) },
    { label: "平均採用スコア", value: avgScore > 0 ? `${avgScore}点` : "—" },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">ダッシュボード</h1>
        <p className="text-sm text-gray-500 mt-1">採用状況</p>
      </div>

      {/* 統計カード */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-5">
            <p className="text-sm text-gray-500">{stat.label}</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* 最近の応募者 */}
        <div className="col-span-2 bg-white rounded-xl border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">最近の応募者</h2>
            <Link href="/candidates" className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">
              すべて見る →
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {!recentCandidates || recentCandidates.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-8">応募者がいません</p>
            ) : (
              recentCandidates.map((c) => (
                <Link
                  key={c.id}
                  href={`/candidates/${c.id}`}
                  className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-indigo-100 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-indigo-700">{c.name[0]}</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{c.name}</p>
                      <p className="text-xs text-gray-500">{c.position}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusStyles[c.status] ?? "bg-gray-100 text-gray-600"}`}>
                      {c.status}
                    </span>
                    {c.score !== null && (
                      <span className="text-sm font-bold text-gray-700">{c.score}点</span>
                    )}
                    <span className="text-xs text-gray-400">{c.applied_at}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* クイックアクション */}
        <div className="space-y-4">
          <div className="bg-indigo-600 rounded-xl p-5 text-white">
            <p className="font-semibold text-sm">面接を開始する</p>
            <p className="text-xs text-indigo-200 mt-1">AIがリアルタイムで質問を提案します</p>
            <Link
              href="/candidates"
              className="mt-4 block text-center bg-white text-indigo-600 text-sm font-semibold py-2 rounded-lg hover:bg-indigo-50 transition-colors"
            >
              応募者を選ぶ
            </Link>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <p className="font-semibold text-sm text-gray-900 mb-3">採用フェーズ別</p>
            <div className="space-y-2">
              {[
                { label: "書類審査中", color: "bg-gray-300" },
                { label: "面接待ち", color: "bg-yellow-400" },
                { label: "面接済み", color: "bg-blue-400" },
                { label: "採用決定", color: "bg-green-400" },
              ].map((phase) => (
                <div key={phase.label} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${phase.color}`} />
                    <span className="text-gray-600">{phase.label}</span>
                  </div>
                  <span className="font-semibold text-gray-900">
                    {phaseCounts[phase.label as keyof typeof phaseCounts]}名
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
