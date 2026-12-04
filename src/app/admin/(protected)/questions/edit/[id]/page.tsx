"use client";

import { EditView, EditViewHeader } from "@/components/refine-ui/views/edit-view";
import { QuestionForm } from "../../_components/question-form";

export default function QuestionEdit() {
  return (
    <EditView>
      <EditViewHeader title="Modifier la question" />
      <QuestionForm />
    </EditView>
  );
}
