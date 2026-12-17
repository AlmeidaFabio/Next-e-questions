"use client"
import React, { createContext, Dispatch, ReactNode, useReducer, useEffect, useRef } from "react";
import { QuizState } from "@/types/QuizState";
import { QuizActions } from "@/types/QuizActions";
import { initialState, quizReducer } from "../reducers/quizReducer";
import { StorageService } from "@/services/storageService";
import { useAuth } from '../contexts/authContext';

type ContextType = {
  state: QuizState;
  dispatch: Dispatch<QuizActions>;
};

type ProviderType = {
  children: ReactNode;
};

export const QuizContext = createContext<ContextType>({
  state: initialState,
  dispatch: () => null,
});

export function QuizProvider({ children }: ProviderType) {
  const [state, dispatch] = useReducer(quizReducer, initialState);
  const { user } = useAuth();
  const userId = user?.id;
  const restoredUserIdRef = useRef<string | null>(null);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Restaura o simulado do usuário atual e limpa o estado ao trocar de conta.
  useEffect(() => {
    let cancelled = false;
    restoredUserIdRef.current = null;

    const restore = async () => {
      if (!userId) {
        dispatch({ type: "RESET_QUIZ", payload: { questions: [] } });
        return;
      }

      const quizzes = await StorageService.loadCurrentQuizzes(userId);
      let quizToRestore = quizzes[0];
      if (typeof window !== 'undefined') {
        const selectedId = localStorage.getItem('current_inprogress_quiz_id');
        if (selectedId) {
          const found = quizzes.find(q => q.id === selectedId);
          if (found) quizToRestore = found;
          // Limpa o id após restaurar
          localStorage.removeItem('current_inprogress_quiz_id');
        }
      }

      if (cancelled) return;

      if (quizToRestore && quizToRestore.questions && quizToRestore.questions.length > 0) {
        dispatch({ type: "RESTORE_PROGRESS", payload: quizToRestore });
      } else {
        dispatch({ type: "RESET_QUIZ", payload: { questions: [] } });
      }

      restoredUserIdRef.current = userId;
    };

    restore();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  // Persistência automática com debounce. O timer (TICK) não dispara gravações.
  const {
    id,
    questions,
    answers,
    currentQuestionIndex,
    finished,
    startTime,
    markedQuestions,
    quizMode,
    timerStartedAt,
  } = state;
  const timerRunning = timerStartedAt !== null;

  useEffect(() => {
    if (!userId || !id || restoredUserIdRef.current !== userId) return;

    const timeout = window.setTimeout(() => {
      if (questions.length > 0) {
        StorageService.saveCurrentQuiz(userId, {
          ...state,
          answerOptionIds: state.answerOptionIds ?? {},
          results: state.results ?? {},
        });
      } else {
        StorageService.removeCurrentQuiz(userId, id);
      }
    }, 700);

    return () => window.clearTimeout(timeout);
    // elapsedTime e timerStartedAt mudam a cada tick; usamos timerRunning para
    // persistir o início/pausa sem gravar a cada segundo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    userId,
    id,
    questions,
    answers,
    currentQuestionIndex,
    finished,
    startTime,
    markedQuestions,
    quizMode,
    timerRunning,
  ]);

  // Salva o cronômetro atual periodicamente enquanto o simulado está ativo.
  useEffect(() => {
    if (!userId || !id || !timerRunning || finished) return;

    const interval = window.setInterval(() => {
      const current = stateRef.current;
      if (current.id && current.questions.length > 0) {
        StorageService.saveCurrentQuizSync(userId, {
          ...current,
          answerOptionIds: current.answerOptionIds ?? {},
          results: current.results ?? {},
        });
      }
    }, 10_000);

    return () => window.clearInterval(interval);
  }, [userId, id, timerRunning, finished]);

  // Garante a gravação do tempo ativo também ao fechar ou sair da página.
  useEffect(() => {
    if (!userId) return;

    const handlePageHide = () => {
      const current = stateRef.current;
      if (!current.id || current.questions.length === 0) return;

      StorageService.saveCurrentQuizSync(userId, {
        ...current,
        answerOptionIds: current.answerOptionIds ?? {},
        results: current.results ?? {},
      });
    };

    window.addEventListener("pagehide", handlePageHide);
    return () => window.removeEventListener("pagehide", handlePageHide);
  }, [userId]);

  return (
    <QuizContext.Provider value={{
      state,
      dispatch
    }}>
      {children}
    </QuizContext.Provider>
  );
}
