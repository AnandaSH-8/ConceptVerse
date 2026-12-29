import { notFound, redirect } from "next/navigation";

import { LearningLessonPage } from "@/components/chapters/learning-lesson-page";
import { getLearningLesson, getLearningLessonIds } from "@/data/learning-lessons";

export function generateStaticParams() {
  return getLearningLessonIds().map((concept) => ({ concept }));
}

export default async function LearningConceptPage({ params }: { params: Promise<{ concept: string }> }) {
  const { concept } = await params;
  if (concept === "intro") redirect("/");
  const lesson = getLearningLesson(concept);
  if (!lesson) notFound();
  return <LearningLessonPage lesson={lesson} />;
}
