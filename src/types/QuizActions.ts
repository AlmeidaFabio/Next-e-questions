import { AnswerResult, Question, Edital } from "./Question";
import { QuizMode } from "./QuizState";

export type QuizActions = 
  | { type: "SET_QUESTIONS"; payload: { questions: Question[] } }
  | { type: "START_QUIZ"; payload: { edital: Edital | null; subjects: string[]; quizMode?: QuizMode } }
  | {
      type: "ANSWER_QUESTION";
      payload: {
        option: string;
        optionId: number;
        questionIndex: number;
        result: AnswerResult;
      };
    }
  | { type: "NEXT_QUESTION" }
  | { type: "RESET_QUIZ"; payload: { questions: Question[] } }
  | { type: "GO_TO_QUESTION"; payload: { index: number } }
  | { type: "CLOSE_EXPLANATION" }
  | { type: "TICK" }
  | { type: "START_TIMER" }
  | { type: "PAUSE_TIMER" }
  | { type: "TOGGLE_MARK_QUESTION"; payload: { questionIndex: number } }
  | { type: "VIEW_QUIZ_DETAILS"; payload: { quiz: unknown } }
  | { type: "FINISH_QUIZ" }
  | { type: "RESTORE_PROGRESS"; payload: Partial<import("./QuizState").QuizState> }; 
