import { supabase } from "@/lib/supabase";
import AddEvaluationButton from "./AddEvaluationButton";

const gapColor = (gap: number) => {
  if (gap >= 0) return "text-green-600";
  if (gap >= -10) return "text-yellow-600";
  return "text-red-600";
};

export default async function TrackingPage() {
  const { data: hired } = await supabase
    .from("candidates")
    .select("id, name, position, score, applied_at")
    .eq("status", "採用決定");

  const employees = await Promise.all(
    (hired ?? []).map(async (emp) => {
      const { data: evaluations } = await supabase
        .from("evaluations")
        .select("*")
        .eq("candidate_id", emp.id)
        .order("evaluated_at", { ascending: true });
      const evals = evaluations ?? [];
      const latest = evals[evals.length - 1];
      const gap = latest ? latest.score - emp.score : 0;
      return { ...emp, evaluations: evals, gap };
    })
  );

  const avgHireScore = employees.length > 0
    ? Math.round(employees.reduce((s, e) => s + e.score, 0) / employees.length)
    : 0;
  const avgGap = employees.length > 0
    ? employees.reduce((s, e) => s + e.gap, 0) / employees.length
    : 0;

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">入社後追跡</h1>
        <p className="text-sm text-gray-500 mt-1">採用評価と入社後パフォーマンスのギャップ分析</p>
      </div>

      {/* サマリー */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm text-gray-500">追跡中の社員</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{employees.length}名</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm text-gray-500">平均採用スコア</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{avgHireScore > 0 ? `${avgHireScore}点` : "—"}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm text-gray-500">平均ギャップ</p>
          <p className={`text-3xl font-bold mt-1 ${gapColor(avgGap)}`}>
            {employees.length > 0 ? `${avgGap > 0 ? "+" : ""}${avgGap.toFixed(1)}点` : "—"}
          </p>
        </div>
      </div>

      {/* 社員リスト */}
      {employees.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-sm text-gray-400">
          採用決定済みの社員がいません
        </div>
      ) : (
        <div className="space-y-4">
          {employees.map((emp) => {
            const latest = emp.evaluations[emp.evaluations.length - 1];
            return (
              <div key={emp.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                      <span className="text-sm font-bold text-indigo-700">{emp.name[0]}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{emp.name}</p>
                      <p className="text-xs text-gray-500">{emp.position}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <p className="text-xs text-gray-500">採用スコア</p>
                      <p className="text-xl font-bold text-gray-900">{emp.score ?? "—"}点</p>
                    </div>
                    {latest && (
                      <div className="text-center">
                        <p className="text-xs text-gray-500">最新評価</p>
                        <p className="text-xl font-bold text-gray-900">{latest.score}点</p>
                      </div>
                    )}
                    {latest && (
                      <div className="text-center">
                        <p className="text-xs text-gray-500">ギャップ</p>
                        <p className={`text-xl font-bold ${gapColor(emp.gap)}`}>
                          {emp.gap > 0 ? "+" : ""}{emp.gap}点
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    {emp.evaluations.map((ev, i) => (
                      <div key={i} className="flex-1 bg-gray-50 rounded-lg p-3 border border-gray-100">
                        <div className="flex justify-between items-start mb-1">
                          <span className="text-xs font-semibold text-gray-600">{ev.period}</span>
                          <span className="text-sm font-bold text-gray-900">{ev.score}点</span>
                        </div>
                        <p className="text-xs text-gray-500 leading-relaxed">{ev.notes}</p>
                        <p className="text-xs text-gray-400 mt-1">評価者: {ev.evaluator}</p>
                      </div>
                    ))}
                    <AddEvaluationButton candidateId={emp.id} candidateName={emp.name} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 採用精度の示唆 */}
      <div className="mt-6 bg-indigo-50 rounded-xl border border-indigo-200 p-5">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-indigo-800">AI分析インサイト</p>
            <p className="text-sm text-indigo-700 mt-1">
              {employees.length >= 5
                ? `採用スコアと入社後評価の相関係数を分析中...（${employees.length}件のデータ）`
                : `データが蓄積されると採用精度向上の提案が表示されます。（現在${employees.length}件 / 5件必要）`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
