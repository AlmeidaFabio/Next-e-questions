"use client";
import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useQuiz } from "@/hooks/useQuiz";
import { useAuth } from "@/contexts/authContext";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { formatTime } from "@/utils/timeUtils";
import { formatTitleCase } from "@/utils/formatLabel";
import { authService } from "@/services/authService";
import questionService from "@/services/questionService";
import ApiError from "@/utils/ApiError";
import type { Option } from "@/types/Question";
import Question, { QuestionExplanation } from "@/components/Question";
import { FaBookmark, FaRegBookmark } from "react-icons/fa";
import styles from "./page.module.css";

export default function QuestionPage() {
  const { state, dispatch } = useQuiz();
  const { logout } = useAuth();
  const router = useRouter();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [showEmptyState, setShowEmptyState] = useState(false);
  const [answerError, setAnswerError] = useState("");
  const displayTime = formatTime(state.elapsedTime);
  const isExamMode = state.quizMode === "exam";
  const markedQuestions = useMemo(() => state.markedQuestions ?? {}, [state.markedQuestions]);

  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0 });
  }, [state.currentQuestionIndex]);

  // Memoized calculations
  const quizData = useMemo(() => {
    const answeredQuestions = Object.keys(state.answers).length;
    const totalQuestions = state.questions.length;
    const currentQuestion = state.questions[state.currentQuestionIndex];
    const currentResult = state.results?.[state.currentQuestionIndex];
    const isCurrentQuestionAnswered = !!state.answers[state.currentQuestionIndex];
    const allQuestionsAnswered = answeredQuestions === totalQuestions;
    const progressPercentage = totalQuestions > 0 ? (answeredQuestions / totalQuestions) * 100 : 0;
    const isCurrentQuestionMarked = !!markedQuestions[state.currentQuestionIndex];
    const markedCount = Object.values(markedQuestions).filter(Boolean).length;

    return {
      currentQuestion,
      currentResult,
      isCurrentQuestionAnswered,
      answeredQuestions,
      totalQuestions,
      allQuestionsAnswered,
      progressPercentage,
      isCurrentQuestionMarked,
      markedCount,
      hasPreviousQuestion: state.currentQuestionIndex > 0,
      hasNextQuestion: state.currentQuestionIndex < totalQuestions - 1,
    };
  }, [state.questions, state.currentQuestionIndex, state.answers, state.results, markedQuestions]);

  // Cronômetro ativo: conta apenas enquanto a página está visível e pausa ao sair.
  useEffect(() => {
    if (quizData.totalQuestions === 0 || state.finished) return;

    const startTimer = () => {
      if (document.visibilityState === "visible") {
        dispatch({ type: "START_TIMER" });
      }
    };

    const pauseTimer = () => {
      dispatch({ type: "PAUSE_TIMER" });
    };

    startTimer();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        startTimer();
      } else {
        pauseTimer();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        dispatch({ type: "TICK" });
      }
    }, 1000);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearInterval(timer);
      pauseTimer();
    };
  }, [quizData.totalQuestions, dispatch, state.finished]);

  // Dá tempo de restaurar o simulado salvo antes de mostrar o estado vazio.
  useEffect(() => {
    if (quizData.currentQuestion) {
      return;
    }

    const timeout = window.setTimeout(() => setShowEmptyState(true), 1200);
    return () => window.clearTimeout(timeout);
  }, [quizData.currentQuestion]);

  // Navigation handlers
  const handleNextQuestion = useCallback(() => {
    if (quizData.hasNextQuestion) {
      dispatch({ type: "NEXT_QUESTION" });
    } else if (quizData.allQuestionsAnswered) {
      router.push("/end");
    } else {
      // Find first unanswered question
      const firstUnansweredIndex = state.questions.findIndex((_: unknown, index: number) => !state.answers[index]);
      if (firstUnansweredIndex !== -1) {
        dispatch({ type: "GO_TO_QUESTION", payload: { index: firstUnansweredIndex } });
      }
    }
  }, [quizData.hasNextQuestion, quizData.allQuestionsAnswered, state.questions, state.answers, dispatch, router]);

  const handlePreviousQuestion = useCallback(() => {
    if (quizData.hasPreviousQuestion) {
      dispatch({ type: "GO_TO_QUESTION", payload: { index: state.currentQuestionIndex - 1 } });
    }
  }, [quizData.hasPreviousQuestion, state.currentQuestionIndex, dispatch]);

  const handleSelectOption = useCallback(async (option: Option) => {
    const currentQuestion = quizData.currentQuestion;

    if (!currentQuestion || isChecking || (!isExamMode && quizData.isCurrentQuestionAnswered)) {
      return;
    }

    setIsChecking(true);
    setAnswerError("");

    try {
      const token = await authService.getToken();

      if (!token) {
        await logout();
        router.push("/login");
        return;
      }

      const result = await questionService.checkAnswer(currentQuestion.id, option.id, token);

      dispatch({
        type: "ANSWER_QUESTION",
        payload: {
          option: option.text,
          optionId: option.id,
          questionIndex: state.currentQuestionIndex,
          result,
        },
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await logout();
        router.push("/login");
        return;
      }

      setAnswerError("Não foi possível validar sua resposta. Verifique sua conexão e tente novamente.");
    } finally {
      setIsChecking(false);
    }
  }, [dispatch, isChecking, isExamMode, logout, quizData, router, state.currentQuestionIndex]);

  const handleFinish = useCallback(() => {
    dispatch({ type: "FINISH_QUIZ" });
    router.push("/end");
  }, [router, dispatch]);

  const handleToggleMark = useCallback(() => {
    dispatch({
      type: "TOGGLE_MARK_QUESTION",
      payload: { questionIndex: state.currentQuestionIndex },
    });
  }, [dispatch, state.currentQuestionIndex]);

  const handleGoToQuestion = useCallback((index: number) => {
    setAnswerError("");
    dispatch({ type: "GO_TO_QUESTION", payload: { index } });
  }, [dispatch]);

  // Loading state
  if (!quizData.currentQuestion) {
    return (
      <ProtectedRoute>
        <main id="conteudo" className={styles.loadingContainer}>
          <div className={styles.loadingCard}>
            {showEmptyState ? (
              <>
                <p className={styles.emptyStateText}>Nenhum simulado em andamento.</p>
                <button
                  className={styles.navButton}
                  onClick={() => router.push("/start")}
                  type="button"
                >
                  Montar simulado
                </button>
              </>
            ) : (
              <span className={styles.loadingText}>Carregando questão...</span>
            )}
          </div>
        </main>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <main id="conteudo" className={styles.container}>
        {/* Header com progresso */}
        <div className={styles.header}>
          <div className={styles.headerGradient}>
            <div className={styles.headerContent}>
              <div className={styles.progressSection}>
                <span className={styles.progressText}>
                  {state.currentQuestionIndex + 1} de {quizData.totalQuestions}
                  {" · "}
                  {isExamMode ? "Modo prova" : "Modo estudo"}
                </span>
                <div
                  className={styles.progressBarContainer}
                  role="progressbar"
                  aria-label="Questões respondidas"
                  aria-valuemin={0}
                  aria-valuemax={quizData.totalQuestions}
                  aria-valuenow={quizData.answeredQuestions}
                >
                  <div 
                    className={styles.progressBar} 
                    style={{ width: `${quizData.progressPercentage}%` }} 
                  />
                </div>
              </div>
              <div className={styles.timeSection}>
                <span className={styles.timeLabel}>Tempo</span>
                <span className={styles.timeText}>{displayTime}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Conteúdo principal */}
        <div ref={scrollContainerRef} className={styles.scrollContainer}>
          <div className={styles.contextRow}>
            <div className={styles.metadataCard}>
              <div className={styles.metadataRow}>
                <div className={styles.metadataItem}>
                  <span className={styles.metadataLabel}>Disciplina</span>
                  <span className={styles.metadataValue}>
                    {formatTitleCase(quizData.currentQuestion.subject)}
                  </span>
                </div>
                <div className={styles.metadataDivider} />
                <div className={styles.metadataItem}>
                  <span className={styles.metadataLabel}>Tópico</span>
                  <span className={styles.metadataValue}>{quizData.currentQuestion.topic}</span>
                </div>
              </div>
            </div>

            <details className={styles.questionMap}>
            <summary className={styles.questionMapSummary}>
              <span>Mapa de questões</span>
              <span className={styles.questionMapStats}>
                {quizData.answeredQuestions}/{quizData.totalQuestions} respondidas
                {quizData.markedCount > 0 ? ` · ${quizData.markedCount} marcadas` : ""}
              </span>
            </summary>
            <div className={styles.questionMapGrid}>
              {state.questions.map((_, index) => {
                const isCurrent = index === state.currentQuestionIndex;
                const isAnswered = state.answers[index] !== undefined;
                const isMarked = !!markedQuestions[index];
                const status = [
                  isCurrent ? "atual" : "",
                  isAnswered ? "respondida" : "em branco",
                  isMarked ? "marcada" : "",
                ].filter(Boolean).join(", ");

                return (
                  <button
                    key={index}
                    className={[
                      styles.questionMapButton,
                      isCurrent ? styles.questionMapCurrent : "",
                      isAnswered ? styles.questionMapAnswered : "",
                      isMarked ? styles.questionMapMarked : "",
                    ].filter(Boolean).join(" ")}
                    onClick={() => handleGoToQuestion(index)}
                    aria-label={`Questão ${index + 1}: ${status}`}
                    aria-current={isCurrent ? "step" : undefined}
                    type="button"
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>
            </details>
          </div>

          <Question
            question={quizData.currentQuestion.question}
            options={quizData.currentQuestion.options}
            answer={quizData.currentResult?.correctAnswer ?? quizData.currentQuestion.answer ?? ""}
            selected={state.answers[state.currentQuestionIndex]}
            isAnswered={!isExamMode && quizData.isCurrentQuestionAnswered}
            isChecking={isChecking}
            onSelect={handleSelectOption}
            explanation=""
            showExplanation={false}
          />

          {isExamMode && quizData.isCurrentQuestionAnswered && (
            <p className={styles.examNotice}>
              Resposta registrada. Você pode alterar sua escolha até finalizar o simulado.
            </p>
          )}

          {answerError && (
            <p className={styles.errorMessage} role="alert">{answerError}</p>
          )}

          {!isExamMode && quizData.isCurrentQuestionAnswered && (
            <QuestionExplanation
              explanation={quizData.currentResult?.explanation ?? quizData.currentQuestion.explanation ?? ""}
            />
          )}

          <div className={styles.navigationButtons}>
            <button
              className={styles.navButton}
              onClick={handlePreviousQuestion}
              disabled={!quizData.hasPreviousQuestion}
              type="button"
            >
              Anterior
            </button>

            <button
              className={`${styles.navButton} ${styles.markButton}`}
              onClick={handleToggleMark}
              aria-pressed={quizData.isCurrentQuestionMarked}
              type="button"
            >
              {quizData.isCurrentQuestionMarked
                ? <FaBookmark size={14} aria-hidden="true" />
                : <FaRegBookmark size={14} aria-hidden="true" />}
              {quizData.isCurrentQuestionMarked ? "Marcada" : "Marcar"}
            </button>

            {quizData.hasNextQuestion && (
              <button
                className={styles.navButton}
                onClick={handleNextQuestion}
                disabled={!isExamMode && !quizData.isCurrentQuestionAnswered}
                type="button"
              >
                Próxima
              </button>
            )}

            {quizData.allQuestionsAnswered && (
              <button
                className={styles.finishButton}
                onClick={handleFinish}
                type="button"
              >
                Finalizar
              </button>
            )}
          </div>
        </div>
      </main>
    </ProtectedRoute>
  );
}
