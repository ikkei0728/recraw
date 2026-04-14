import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";

const statusStyles: Record<string, string> = {
  "面接待ち": "bg-yellow-100 text-yellow-700",
  "面接済み": "bg-blue-100 text-blue-700",
  "書類審査中": "bg-gray-100 text-gray-600",
  "採用決定": "bg-green-100 text-green-700",
  "不採用": "bg-red-100 text-red-600",
};

export default async function CandidateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [{ data: candidate }, { data: interviews }] = await Promise.all([
    supabase.from("candidates").select("*").eq("id", id).single(),
    supabase.from("interviews").select("id, score, overall_note, conducted_at").eq("candidate_id", id).order("conducted_at", { ascending: false }),
  ]);

  if (!candidate) notFound();

  return (
    <div className="p-8">
      <div className="mb-6">
        <Link href="/candidates" className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          応募者一覧に戻る
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* プロフィール */}
        <div className="col-span-1 space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mb-3">
                <span className="text-2xl font-bold text-indigo-700">{candidate.name[0]}</span>
              </div>
              <h2 className="text-lg font-bold text-gray-900">{candidate.name}</h2>
              <p className="text-sm text-gray-500">{candidate.position}</p>
              <span className={`mt-2 text-xs px-2.5 py-1 rounded-full font-medium ${statusStyles[candidate.status] ?? "bg-gray-100 text-gray-600"}`}>
                {candidate.status}
              </span>
            </div>

            <div className="mt-6 space-y-3 text-sm">
              {candidate.email && (
                <div className="flex items-center gap-2 text-gray-600">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  {candidate.email}
                </div>
              )}
              {candidate.phone && (
                <div className="flex items-center gap-2 text-gray-600">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  {candidate.phone}
                </div>
              )}
              {candidate.experience && (
                <div className="flex items-center gap-2 text-gray-600">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  {candidate.experience}の経験
                </div>
              )}
            </div>
          </div>

          {/* スキル */}
          {candidate.skills && candidate.skills.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">スキル</h3>
              <div className="flex flex-wrap gap-2">
                {candidate.skills.map((skill: string) => (
                  <span key={skill} className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-md font-medium">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* メインコンテンツ */}
        <div className="col-span-2 space-y-4">
          {/* 自己紹介 */}
          {candidate.summary && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">経歴概要</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{candidate.summary}</p>
            </div>
          )}

          {/* 面接開始ボタン */}
          {candidate.status === "面接待ち" && (
            <Link
              href={`/interviews/${id}`}
              className="block w-full bg-indigo-600 text-white text-center py-3 rounded-xl font-semibold hover:bg-indigo-700 transition-colors"
            >
              面接を開始する（AIサポートあり）
            </Link>
          )}

          {/* 面接履歴 */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">面接履歴</h3>
            {!interviews || interviews.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">まだ面接記録がありません</p>
            ) : (
              <div className="space-y-3">
                {interviews.map((interview) => (
                  <div key={interview.id} className="border border-gray-100 rounded-lg p-4">
                    <div className="flex justify-between">
                      <span className="text-sm font-medium text-gray-700">
                        {new Date(interview.conducted_at).toLocaleDateString("ja-JP")}
                      </span>
                      {interview.score !== null && (
                        <span className="text-sm font-bold text-indigo-600">{interview.score}点</span>
                      )}
                    </div>
                    {interview.overall_note && (
                      <p className="text-sm text-gray-500 mt-1">{interview.overall_note}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
