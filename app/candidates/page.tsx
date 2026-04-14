import Link from "next/link";
import { supabase } from "@/lib/supabase";

const statusStyles: Record<string, string> = {
  "面接待ち": "bg-yellow-100 text-yellow-700",
  "面接済み": "bg-blue-100 text-blue-700",
  "書類審査中": "bg-gray-100 text-gray-600",
  "採用決定": "bg-green-100 text-green-700",
  "不採用": "bg-red-100 text-red-600",
};

export default async function CandidatesPage() {
  const { data: candidates } = await supabase
    .from("candidates")
    .select("id, name, position, status, score, applied_at, experience")
    .order("created_at", { ascending: false });

  const list = candidates ?? [];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">応募者管理</h1>
          <p className="text-sm text-gray-500 mt-1">全{list.length}名の応募者</p>
        </div>
        <Link
          href="/candidates/new"
          className="bg-indigo-600 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          応募者を追加
        </Link>
      </div>

      {/* フィルター */}
      <div className="flex gap-2 mb-6">
        {["すべて", "書類審査中", "面接待ち", "面接済み", "採用決定"].map((f) => (
          <button
            key={f}
            className={`text-sm px-3 py-1.5 rounded-full font-medium transition-colors ${
              f === "すべて"
                ? "bg-indigo-600 text-white"
                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* 応募者テーブル */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {list.length === 0 ? (
          <div className="text-center py-16 text-sm text-gray-400">
            応募者がいません。「応募者を追加」から登録してください。
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left text-xs font-semibold text-gray-500 px-6 py-3">氏名</th>
                <th className="text-left text-xs font-semibold text-gray-500 px-6 py-3">ポジション</th>
                <th className="text-left text-xs font-semibold text-gray-500 px-6 py-3">経験年数</th>
                <th className="text-left text-xs font-semibold text-gray-500 px-6 py-3">ステータス</th>
                <th className="text-left text-xs font-semibold text-gray-500 px-6 py-3">スコア</th>
                <th className="text-left text-xs font-semibold text-gray-500 px-6 py-3">応募日</th>
                <th className="text-left text-xs font-semibold text-gray-500 px-6 py-3">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {list.map((c) => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="text-sm font-medium text-indigo-700">{c.name[0]}</span>
                      </div>
                      <Link href={`/candidates/${c.id}`} className="text-sm font-medium text-gray-900 hover:text-indigo-600">
                        {c.name}
                      </Link>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">{c.position}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{c.experience}</td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusStyles[c.status] ?? "bg-gray-100 text-gray-600"}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-semibold text-gray-700">
                    {c.score !== null ? `${c.score}点` : "—"}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">{c.applied_at}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Link href={`/candidates/${c.id}`} className="text-xs text-indigo-600 hover:text-indigo-700 font-medium">
                        詳細
                      </Link>
                      {c.status === "面接待ち" && (
                        <Link
                          href={`/interviews/${c.id}`}
                          className="text-xs bg-indigo-600 text-white px-2.5 py-1 rounded-md font-medium hover:bg-indigo-700 transition-colors"
                        >
                          面接開始
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
