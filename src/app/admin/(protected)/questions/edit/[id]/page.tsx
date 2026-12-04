"use client";

import { useParams } from "next/navigation";
import { useOne } from "@refinedev/core";

import { EditView, EditViewHeader } from "@/components/refine-ui/views/edit-view";
import { Separator } from "@/components/ui/separator";
import { QuestionForm } from "../../_components/question-form";
import { AnswersSection } from "../../_components/answers-section";
import type { Question } from "../../_components/types";

export default function QuestionEdit() {
  const { id } = useParams<{ id: string }>();

  // Same query key as the form's own fetch, so this hits the cache.
  // Uses the *saved* kind: runtime_max appears once a kind change is saved.
  const { result: question } = useOne<Question>({ resource: "questions", id });

  return (
    <EditView>
      <EditViewHeader title="Modifier la question" />
      <QuestionForm />
      {question && (
        <>
          <Separator className="my-4" />
          <AnswersSection questionId={question.id} kind={question.kind} />
        </>
      )}
    </EditView>
  );
}
