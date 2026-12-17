"use client";
import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useQuiz } from "@/hooks/useQuiz";
import { Question } from "@/types/Question";
import { QuizMode } from "@/types/QuizState";

export function useRetryQuiz() {
  const { dispatch } = useQuiz();
  const router = useRouter();

  return useCallback((questions: Question[], quizMode: QuizMode = "study") => {
    const sanitizedQuestions: Question[] = questions
      .filter(question => question.options?.length > 0)
      .map(question => ({
        id: question.id,
        question: question.question,
        subject: question.subject,
        topic: question.topic,
        options: question.options.map(option => ({
          id: option.id,
          text: option.text,
        })),
      }));

    if (sanitizedQuestions.length === 0) return false;

    const subjects = Array.from(
      new Set(sanitizedQuestions.map(question => question.subject).filter(Boolean))
    );

    dispatch({
      type: "SET_QUESTIONS",
      payload: { questions: sanitizedQuestions },
    });
    dispatch({
      type: "START_QUIZ",
      payload: { edital: null, subjects, quizMode },
    });
    router.push("/question");
    return true;
  }, [dispatch, router]);
}
