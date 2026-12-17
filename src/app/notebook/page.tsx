"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/contexts/authContext";
import { useRetryQuiz } from "@/hooks/useRetryQuiz";
import { StorageService } from "@/services/storageService";
import { buildErrorEntries, ErrorEntry } from "@/utils/errorNotebook";
import { formatTitleCase } from "@/utils/formatLabel";
import { SavedQuiz } from "@/types/Storage";
import {
  FaArrowLeft,
  FaBookOpen,
  FaCheckCircle,
  FaExclamationTriangle,
  FaRedoAlt,
  FaTimesCircle,
} from "react-icons/fa";
import styles from "./notebook.module.css";

export default function NotebookPage() {
  return (
    <ProtectedRoute>
      <AppShell>
        <NotebookContent />
      </AppShell>
    </ProtectedRoute>
  );
}

function NotebookContent() {
  const router = useRouter();
  const { user } = useAuth();
  const startRetry = useRetryQuiz();
  const [quizzes, setQuizzes] = useState<SavedQuiz[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("all");
  const [retryError, setRetryError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadQuizzes = async () => {
      setIsLoading(true);
      setLoadError("");

      try {
        if (!user?.id) return;
        const savedQuizzes = await StorageService.loadSavedQuizzes(user.id);
        if (!cancelled) setQuizzes(savedQuizzes);
      } catch {
        if (!cancelled) setLoadError("Não foi possível carregar o caderno de erros.");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadQuizzes();

    return () => {
      cancelled = true;
    };
  }, [user, reloadKey]);

  const errorEntries = useMemo(() => buildErrorEntries(quizzes), [quizzes]);

  const subjects = useMemo(
    () => Array.from(new Set(errorEntries.map(entry => entry.question.subject).filter(Boolean))).sort((a, b) =>
      formatTitleCase(a).localeCompare(formatTitleCase(b), "pt-BR")
    ),
    [errorEntries]
  );

  useEffect(() => {
    if (selectedSubject !== "all" && !subjects.includes(selectedSubject)) {
      setSelectedSubject("all");
    }
  }, [selectedSubject, subjects]);

  const filteredEntries = selectedSubject === "all"
    ? errorEntries
    : errorEntries.filter(entry => entry.question.subject === selectedSubject);

  const handleRetry = (entries: ErrorEntry[]) => {
    setRetryError("");
    const started = startRetry(entries.map(entry => entry.question));
    if (!started) {
      setRetryError("Não foi possível preparar as questões para revisão.");
    }
  };

  return (
    <main id="conteudo" className={styles.container}>
      <div className={styles.content}>
        <div className={styles.pageHeader}>
          <button
            className={styles.backButton}
            onClick={() => router.back()}
            type="button"
          >
            <FaArrowLeft aria-hidden="true" /> Voltar
          </button>
          <div className={styles.headingText}>
            <h1 className={styles.title}>Caderno de Erros</h1>
            <p className={styles.subtitle}>
              Revise as questões que você errou nos seus simulados.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className={styles.loadingState} role="status" aria-live="polite">
            <span className={styles.loadingSpinner} aria-hidden="true" />
            Carregando caderno de erros...
          </div>
        ) : loadError ? (
          <div className={styles.emptyState} role="alert">
            <FaExclamationTriangle className={styles.emptyIcon} aria-hidden="true" />
            <h2 className={styles.emptyTitle}>{loadError}</h2>
            <button
              className={styles.primaryButton}
              onClick={() => setReloadKey(value => value + 1)}
              type="button"
            >
              Tentar novamente
            </button>
          </div>
        ) : errorEntries.length === 0 ? (
          <div className={styles.emptyState}>
            <FaBookOpen className={styles.emptyIcon} aria-hidden="true" />
            <h2 className={styles.emptyTitle}>Nenhum erro para revisar</h2>
            <p className={styles.emptyText}>
              Quando você errar uma questão em um simulado, ela aparecerá aqui
              para revisão.
            </p>
            <button
              className={styles.primaryButton}
              onClick={() => router.push("/start")}
              type="button"
            >
              Montar simulado
            </button>
          </div>
        ) : (
          <>
            <section className={styles.summaryCard} aria-label="Resumo do caderno de erros">
              <div>
                <h2 className={styles.summaryTitle}>
                  {errorEntries.length} {errorEntries.length === 1 ? "questão para revisar" : "questões para revisar"}
                </h2>
                <p className={styles.summaryDescription}>
                  Consideramos sua tentativa mais recente de cada questão. Ao
                  acertar novamente, ela sai do caderno.
                </p>
              </div>
              <button
                className={styles.retryButton}
                onClick={() => handleRetry(filteredEntries)}
                disabled={filteredEntries.length === 0}
                type="button"
              >
                <FaRedoAlt aria-hidden="true" />
                {selectedSubject === "all" ? "Refazer erradas" : "Refazer filtradas"}
              </button>
            </section>

            {retryError && (
              <p className={styles.inlineError} role="alert">{retryError}</p>
            )}

            {subjects.length > 1 && (
              <div className={styles.filters}>
                <span className={styles.filterLabel}>Filtrar por disciplina</span>
                <div className={styles.filterList}>
                  <button
                    className={styles.filterChip}
                    onClick={() => setSelectedSubject("all")}
                    aria-pressed={selectedSubject === "all"}
                    type="button"
                  >
                    Todas ({errorEntries.length})
                  </button>
                  {subjects.map(subject => (
                    <button
                      key={subject}
                      className={styles.filterChip}
                      onClick={() => setSelectedSubject(subject)}
                      aria-pressed={selectedSubject === subject}
                      type="button"
                    >
                      {formatTitleCase(subject)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className={styles.errorList}>
              {filteredEntries.map(entry => (
                <article className={styles.errorCard} key={`${entry.quizId}-${entry.question.id}`}>
                  <div className={styles.cardHeader}>
                    <span className={styles.subjectBadge}>
                      {formatTitleCase(entry.question.subject)}
                    </span>
                    <span className={styles.errorDate}>
                      Tentativa de {new Date(entry.date).toLocaleDateString("pt-BR")}
                    </span>
                  </div>

                  <p className={styles.questionText}>{entry.question.question}</p>
                  {entry.question.topic && (
                    <p className={styles.topic}>Tópico: {entry.question.topic}</p>
                  )}

                  <div className={styles.answerGrid}>
                    <div className={`${styles.answerBox} ${styles.wrongAnswer}`}>
                      <span className={styles.answerLabel}>
                        <FaTimesCircle aria-hidden="true" /> Sua resposta
                      </span>
                      <span>{entry.userAnswer}</span>
                    </div>
                    <div className={`${styles.answerBox} ${styles.correctAnswer}`}>
                      <span className={styles.answerLabel}>
                        <FaCheckCircle aria-hidden="true" /> Resposta correta
                      </span>
                      <span>{entry.correctAnswer}</span>
                    </div>
                  </div>

                  {entry.question.explanation && (
                    <details className={styles.explanation}>
                      <summary>Ver explicação</summary>
                      <p>{entry.question.explanation}</p>
                    </details>
                  )}
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
