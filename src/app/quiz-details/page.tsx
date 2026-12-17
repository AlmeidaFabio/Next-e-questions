"use client";
import React, { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/authContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StorageService } from "@/services/storageService";
import { formatTime } from "@/utils/timeUtils";
import { formatTitleCase } from "@/utils/formatLabel";
import styles from "./quiz-details.module.css";
import { SavedQuiz } from "@/types/Storage";

import { FaArrowLeft, FaEye, FaTrash } from "react-icons/fa";
import { useSearchParams } from "next/navigation";

export default function QuizDetailsPage() {
  return (
    <ProtectedRoute>
      <AppShell>
        <Suspense fallback={<div className={styles.container}><div className={styles.loading}>Carregando detalhes...</div></div>}>
          <QuizDetailsContent />
        </Suspense>
      </AppShell>
    </ProtectedRoute>
  );
}

function QuizDetailsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [quiz, setQuiz] = useState<SavedQuiz | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAnswers, setShowAnswers] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Pega o id do quiz via query param (?id=...)
  const quizId = searchParams.get("id");

  useEffect(() => {
    const loadQuizDetails = async () => {
      if (user?.id && quizId) {
        try {
          const quizzes = await StorageService.loadSavedQuizzes(user.id);
          const found = quizzes.find((q) => q.id === quizId);
          if (found) {
            setQuiz(found);
          } else {
            setError("Simulado não encontrado.");
          }
        } catch {
          setError("Erro ao carregar detalhes do simulado.");
        } finally {
          setIsLoading(false);
        }
      } else {
        setIsLoading(false);
        setError("Simulado não encontrado.");
      }
    };
    loadQuizDetails();
  }, [user, quizId]);

  const handleDeleteQuiz = async () => {
    if (!quiz || !user?.id) return;
    setDeleteDialogOpen(false);
    setDeleteError("");

    try {
      await StorageService.deleteSavedQuiz(user.id, quiz.id);
      router.back();
    } catch {
      setDeleteError("Erro ao excluir simulado. Tente novamente.");
    }
  };

  if (isLoading) {
    return (
      <main id="conteudo" className={styles.container}>
        <div className={styles.loading}>Carregando detalhes...</div>
      </main>
    );
  }

  if (error || !quiz) {
    return (
      <main id="conteudo" className={styles.container}>
        <div className={styles.error}>{error || "Erro ao carregar detalhes do simulado"}</div>
        <div className={styles.header}>
          <button className={styles.backButton} onClick={() => router.back()} type="button">
            <FaArrowLeft /> Voltar
          </button>
          <h1 className={styles.title}>Detalhes do Simulado</h1>
        </div>
      </main>
    );
  }

  const percentage = Math.round((quiz.score / quiz.totalQuestions) * 100);
  const date = new Date(quiz.date).toLocaleDateString("pt-BR");
  const time = formatTime(quiz.timeSpent);

  return (
    <main id="conteudo" className={styles.container}>
      <div className={styles.header}>
        <button className={styles.backButton} onClick={() => router.back()} type="button">
          <FaArrowLeft /> Voltar
        </button>
        <h1 className={styles.title}>Detalhes do Simulado</h1>
      </div>
      <div className={styles.card}>
        <div className={styles.scoreSection}>
          <span className={styles.scoreTitle}>Pontuação</span>
          <span className={styles.scoreValue}>{quiz.score}/{quiz.totalQuestions}</span>
          <span className={styles.scoreBadge} data-status={percentage >= 70 ? "success" : percentage >= 50 ? "warning" : "error"}>
            {percentage}%
          </span>
        </div>
        <div className={styles.detailsSection}>
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>Data</span>
            <span className={styles.detailValue}>{date}</span>
          </div>
          <div className={styles.detailItem}>
            <span className={styles.detailLabel}>Tempo</span>
            <span className={styles.detailValue}>{time}</span>
          </div>
          {quiz.subjects && quiz.subjects.length > 0 && (
            <div className={styles.detailItem}>
              <span className={styles.detailLabel}>Disciplinas</span>
              <span className={styles.detailValue}>
                {quiz.subjects.map(formatTitleCase).join(", ")}
              </span>
            </div>
          )}
        </div>
      </div>
      <div className={styles.actionsSection}>
        <button
          className={styles.actionButton}
          type="button"
          onClick={() => setShowAnswers((v) => !v)}
        >
          <FaEye /> {showAnswers ? 'Ocultar Respostas' : 'Ver Respostas'}
        </button>
        <button className={styles.deleteButton} type="button" onClick={() => setDeleteDialogOpen(true)}>
          <FaTrash /> Excluir
        </button>
      </div>
      {deleteError && (
        <p className={styles.error} role="alert">{deleteError}</p>
      )}
      {/* Respostas do simulado */}
      {showAnswers && (
        <div className={styles.answersSection}>
          {quiz.questions.map((question, idx) => {
            const userAnswer = quiz.answers[idx];
            return (
              <div className={styles.questionCard} key={question.id}>
                <div className={styles.questionTitle}>
                  {idx + 1}. {question.question}
                </div>
                <div className={styles.optionsList}>
                  {question.options.map(option => {
                    const isCorrect = option.text === question.answer;
                    const isUser = option.text === userAnswer;
                    const isIncorrect = isUser && !isCorrect;
                    return (
                      <div
                        key={option.id}
                        className={[
                          styles.optionItem,
                          isCorrect ? styles.correct : '',
                          isIncorrect ? styles.incorrect : '',
                          isUser ? styles.user : '',
                        ].filter(Boolean).join(' ')}
                      >
                        {option.text}
                        {isCorrect && <span style={{marginLeft: 8}}>✔</span>}
                        {isIncorrect && <span style={{marginLeft: 8}}>✗</span>}
                      </div>
                    );
                  })}
                </div>
                {question.explanation && (
                  <div className={styles.explanation}>
                    <strong>Explicação:</strong> {question.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <ConfirmDialog
        open={deleteDialogOpen}
        title="Excluir simulado?"
        message="Este simulado será removido do histórico e esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        onConfirm={handleDeleteQuiz}
        onCancel={() => setDeleteDialogOpen(false)}
        danger
      />
    </main>
  );
} 
