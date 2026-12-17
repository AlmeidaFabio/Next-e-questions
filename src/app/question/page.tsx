"use client";
import React, { useState, useEffect, useMemo, useCallback } from "react";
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
import Question from "@/components/Question";
import styles from "./page.module.css";

export default function QuestionPage() {
  const { state, dispatch } = useQuiz();
  const { logout } = useAuth();
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(false);
  const [showEmptyState, setShowEmptyState] = useState(false);
  const [answerError, setAnswerError] = useState("");
  const displayTime = formatTime(state.elapsedTime);

  // Memoized calculations
  const quizData = useMemo(() => {
    const answeredQuestions = Object.keys(state.answers).length;
    const totalQuestions = state.questions.length;
    const currentQuestion = state.questions[state.currentQuestionIndex];
    const currentResult = state.results?.[state.currentQuestionIndex];
    const isCurrentQuestionAnswered = !!state.answers[state.currentQuestionIndex];
    const allQuestionsAnswered = answeredQuestions === totalQuestions;
    const progressPercentage = totalQuestions > 0 ? (answeredQuestions / totalQuestions) * 100 : 0;

    return {
      currentQuestion,
      currentResult,
      isCurrentQuestionAnswered,
      answeredQuestions,
      totalQuestions,
      allQuestionsAnswered,
      progressPercentage,
      hasPreviousQuestion: state.currentQuestionIndex > 0,
      hasNextQuestion: state.currentQuestionIndex < totalQuestions - 1,
    };
  }, [state.questions, state.currentQuestionIndex, state.answers, state.results]);

  // Timer effect
  useEffect(() => {
    if (quizData.totalQuestions === 0 || state.finished) return;

    const timer = setInterval(() => {
      dispatch({ type: "TICK" });
    }, 1000);

    if (quizData.allQuestionsAnswered) {
      clearInterval(timer);
    }

    return () => clearInterval(timer);
  }, [quizData.totalQuestions, quizData.allQuestionsAnswered, dispatch, state.finished]);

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

    if (!currentQuestion || quizData.isCurrentQuestionAnswered || isChecking) {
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
  }, [dispatch, isChecking, logout, quizData, router, state.currentQuestionIndex]);

  const handleFinish = useCallback(() => {
    dispatch({ type: "FINISH_QUIZ" });
    router.push("/end");
  }, [router, dispatch]);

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
        <div className={styles.scrollContainer}>
          {/* Metadata Card */}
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

          {/* Enunciado da questão */}
          <Question
            question={quizData.currentQuestion.question}
            options={quizData.currentQuestion.options}
            answer={quizData.currentResult?.correctAnswer ?? quizData.currentQuestion.answer ?? ""}
            selected={state.answers[state.currentQuestionIndex]}
            isAnswered={quizData.isCurrentQuestionAnswered}
            isChecking={isChecking}
            onSelect={handleSelectOption}
            explanation={quizData.currentResult?.explanation ?? quizData.currentQuestion.explanation ?? ""}
          />

          {answerError && (
            <p className={styles.errorMessage} role="alert">{answerError}</p>
          )}

          {/* Navegação entre questões */}
          <div className={styles.navigationButtons}>
            <button
              className={styles.navButton}
              onClick={handlePreviousQuestion}
              disabled={!quizData.hasPreviousQuestion}
              type="button"
            >
              Anterior
            </button>
            
            {quizData.hasNextQuestion && (
              <button
                className={styles.navButton}
                onClick={handleNextQuestion}
                disabled={!quizData.isCurrentQuestionAnswered}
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
