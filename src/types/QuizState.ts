import { AnswerResult, Question, Edital } from "./Question";

export type QuizMode = "study" | "exam";

export type QuizState = {
  questions: Question[];
  currentQuestionIndex: number;
  score: number;
  selectedSubjects: string[];
  selectedEdital: Edital | null;
  answers: Record<number, string>;
  answerOptionIds: Record<number, number>;
  results: Record<number, AnswerResult>;
  startTime: number | null;
  elapsedTime: number;
  timerStartedAt: number | null;
  quizMode: QuizMode;
  markedQuestions: Record<number, boolean>;
  selectedQuizForDetails?: unknown;
  finished?: boolean;
  id: string;
};
