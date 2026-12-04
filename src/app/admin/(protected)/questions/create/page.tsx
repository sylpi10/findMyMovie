"use client";

import {
  CreateView,
  CreateViewHeader,
} from "@/components/refine-ui/views/create-view";
import { QuestionForm } from "../_components/question-form";

export default function QuestionCreate() {
  return (
    <CreateView>
      <CreateViewHeader title="Nouvelle question" />
      <QuestionForm />
    </CreateView>
  );
}
