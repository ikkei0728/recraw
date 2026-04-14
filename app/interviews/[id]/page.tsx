import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import InterviewClient from "./InterviewClient";

export default async function InterviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data: candidate } = await supabase
    .from("candidates")
    .select("id, name, position, experience, skills, summary")
    .eq("id", id)
    .single();

  if (!candidate) notFound();

  return <InterviewClient candidate={candidate} />;
}
