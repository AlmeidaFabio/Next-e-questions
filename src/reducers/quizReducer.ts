import { QuizActions } from "@/types/QuizActions";
import { QuizState } from "@/types/QuizState";

const calculateElapsedTime = (startTime: number | null): number => {
  return startTime ? Date.now() - startTime : 0;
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
        score: 0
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
        id: generateQuizId(),
      };

    case "ANSWER_QUESTION": {
      const questionIndex = action.payload.questionIndex;
      const { result } = action.payload;

      return {
        ...state,
        score: result.correct ? state.score + 1 : state.score,
        answers: { ...state.answers, [questionIndex]: action.payload.option },
        answerOptionIds: { ...state.answerOptionIds, [questionIndex]: action.payload.optionId },
        results: { ...state.results, [questionIndex]: result },
        elapsedTime: calculateElapsedTime(state.startTime)
      };
    }

    case "NEXT_QUESTION":
      return {
        ...state,
        currentQuestionIndex: state.currentQuestionIndex + 1,
        elapsedTime: calculateElapsedTime(state.startTime)
      };

    case "GO_TO_QUESTION":
      return {
        ...state,
        currentQuestionIndex: action.payload.index,
        elapsedTime: calculateElapsedTime(state.startTime)
      };

    case "RESET_QUIZ":
      return { ...initialState };

    case "TICK":
      return {
        ...state,
        elapsedTime: calculateElapsedTime(state.startTime)
      };

    case "FINISH_QUIZ":
      return {
        ...state,
        finished: true,
        elapsedTime: calculateElapsedTime(state.startTime)
      };

    case "RESTORE_PROGRESS":
      return {
        ...initialState,
        ...action.payload,
      };

    default:
      return state;
  }
}
