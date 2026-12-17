import { QuizActions } from "@/types/QuizActions";
import { QuizState } from "@/types/QuizState";

const accumulateElapsedTime = (elapsedTime: number, timerStartedAt: number | null): number => {
  if (timerStartedAt === null) return elapsedTime;
  return elapsedTime + Math.max(0, Date.now() - timerStartedAt);
};

const generateQuizId = (): string => {
  return `quiz_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const initialState: QuizState = {
  questions: [],
  currentQuestionIndex: 0,
  score: 0,
  selectedSubjects: [],
  selectedEdital: null,
  answers: {},
  answerOptionIds: {},
  results: {},
  startTime: null,
  elapsedTime: 0,
  timerStartedAt: null,
  quizMode: "study",
  markedQuestions: {},
  finished: false,
  id: ""
};

export function quizReducer(state: QuizState, action: QuizActions): QuizState {
  switch (action.type) {
    case "SET_QUESTIONS":
      return {
        ...state,
        questions: action.payload.questions,
        answers: {},
        answerOptionIds: {},
        results: {},
        currentQuestionIndex: 0,
        score: 0,
        markedQuestions: {},
      };

    case "START_QUIZ":
      return {
        ...state,
        selectedEdital: action.payload.edital,
        selectedSubjects: action.payload.subjects,
        currentQuestionIndex: 0,
        score: 0,
        answers: {},
        answerOptionIds: {},
        results: {},
        startTime: Date.now(),
        elapsedTime: 0,
        timerStartedAt: null,
        quizMode: action.payload.quizMode ?? "study",
        markedQuestions: {},
        finished: false,
        id: generateQuizId(),
      };

    case "ANSWER_QUESTION": {
      const questionIndex = action.payload.questionIndex;
      const { result } = action.payload;
      const previousResult = state.results[questionIndex];
      const previousScore = previousResult?.correct ? 1 : 0;
      const currentScore = result.correct ? 1 : 0;

      return {
        ...state,
        score: Math.max(0, state.score + currentScore - previousScore),
        answers: { ...state.answers, [questionIndex]: action.payload.option },
        answerOptionIds: { ...state.answerOptionIds, [questionIndex]: action.payload.optionId },
        results: { ...state.results, [questionIndex]: result },
      };
    }

    case "NEXT_QUESTION":
      return {
        ...state,
        currentQuestionIndex: state.currentQuestionIndex + 1,
      };

    case "GO_TO_QUESTION":
      return {
        ...state,
        currentQuestionIndex: action.payload.index,
      };

    case "RESET_QUIZ":
      return { ...initialState };

    case "TICK":
      if (state.timerStartedAt === null) return state;
      return {
        ...state,
        elapsedTime: accumulateElapsedTime(state.elapsedTime, state.timerStartedAt),
        timerStartedAt: Date.now(),
      };

    case "START_TIMER":
      if (state.finished || state.timerStartedAt !== null) return state;
      return {
        ...state,
        timerStartedAt: Date.now(),
      };

    case "PAUSE_TIMER":
      if (state.timerStartedAt === null) return state;
      return {
        ...state,
        elapsedTime: accumulateElapsedTime(state.elapsedTime, state.timerStartedAt),
        timerStartedAt: null,
      };

    case "TOGGLE_MARK_QUESTION": {
      const index = action.payload.questionIndex;
      const markedQuestions = { ...state.markedQuestions };

      if (markedQuestions[index]) {
        delete markedQuestions[index];
      } else {
        markedQuestions[index] = true;
      }

      return {
        ...state,
        markedQuestions,
      };
    }

    case "FINISH_QUIZ":
      return {
        ...state,
        finished: true,
        elapsedTime: accumulateElapsedTime(state.elapsedTime, state.timerStartedAt),
        timerStartedAt: null,
      };

    case "RESTORE_PROGRESS":
      return {
        ...initialState,
        ...action.payload,
        timerStartedAt: null,
        finished: action.payload.finished ?? false,
      };

    default:
      return state;
  }
}
