"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from '@/contexts/authContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AppShell } from '@/components/AppShell';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StorageService } from '@/services/storageService';
import { QuizState } from '@/types/QuizState';
import { formatTime } from '@/utils/timeUtils';
import { formatTitleCase } from '@/utils/formatLabel';
import { FaHourglassHalf } from 'react-icons/fa';
import styles from '../history/history.module.css';

export default function InProgressPage() {
  return (
    <ProtectedRoute>
      <AppShell>
        <InProgressContent />
      </AppShell>
    </ProtectedRoute>
  );
}

function InProgressContent() {
  const router = useRouter();
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState<Partial<QuizState>[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [quizToDiscard, setQuizToDiscard] = useState<Partial<QuizState> | null>(null);
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    const fetchQuizzes = async () => {
      if (user?.id) {
        try {
          const currentQuizzes = await StorageService.loadCurrentQuizzes(user.id);
          setQuizzes(currentQuizzes.filter(q => !q.finished));
        } catch (error) {
          console.error("Error fetching current quizzes:", error);
        } finally {
          setIsLoading(false);
        }
      } else {
        setIsLoading(false);
      }
    };
    fetchQuizzes();
  }, [user]);

  const handleQuizClick = (quizId: string) => {
    const quizExists = quizzes.some(q => q.id === quizId);
    if (!quizExists) {
      setStatusMessage("Simulado não encontrado ou foi removido.");
      return;
    }
    localStorage.setItem('current_inprogress_quiz_id', quizId);
    router.push(`/question`);
  };

  const handleDiscardConfirm = async () => {
    if (!user?.id || !quizToDiscard?.id) return;

    await StorageService.removeCurrentQuiz(user.id, quizToDiscard.id);
    setQuizzes(previous => previous.filter(quiz => quiz.id !== quizToDiscard.id));
    setQuizToDiscard(null);
    setStatusMessage("Simulado descartado.");
  };

  if (isLoading) {
    return (
      <main id="conteudo" className={styles['history-loading-container']}>
        <div className={styles['history-loader']} />
        <span className={styles['history-loading-text']}>Carregando simulados em andamento...</span>
      </main>
    );
  }

  return (
    <main id="conteudo" className={styles['history-container']}>
      <div className={styles['history-header']}>
        <button
          className={styles['history-back-button']}
          onClick={() => router.back()}
          type="button"
        >
           Voltar
        </button>
        <h1 className={styles['history-title']}>Simulados em Andamento</h1>
      </div>
      {statusMessage && (
        <p className={styles['history-status']} role="status" aria-live="polite">
          {statusMessage}
        </p>
      )}
      {quizzes.length === 0 ? (
        <div className={styles['history-empty-container']}>
          <span className={styles['history-empty-icon']} aria-hidden="true"><FaHourglassHalf /></span>
          <h2 className={styles['history-empty-title']}>Nenhum simulado em andamento</h2>
          <p className={styles['history-empty-text']}>
            Inicie um simulado e salve para continuar depois.
          </p>
        </div>
      ) : (
        <div className={styles['history-list-content']}>
          {quizzes.map((quiz) => (
            <div key={quiz.id} className={styles['history-quiz-row']}>
              <button
                className={styles['history-quiz-item']}
                onClick={() => handleQuizClick(quiz.id!)}
                type="button"
              >
                <div className={styles['history-quiz-item-gradient']}>
                  <div className={styles['history-quiz-item-header']}>
                    <span className={styles['history-quiz-date']}>
                      {quiz.startTime ? new Date(quiz.startTime).toLocaleDateString("pt-BR") : ""}
                    </span>
                  </div>
                  <div className={styles['history-quiz-item-content']}>
                    <span className={styles['history-quiz-score']}>
                      {quiz.answers ? Object.keys(quiz.answers).length : 0}/{quiz.questions ? quiz.questions.length : 0} respondidas
                    </span>
                    <span className={styles['history-quiz-time']}>
                      Tempo: {quiz.elapsedTime ? formatTime(quiz.elapsedTime) : '0:00'}
                    </span>
                    {quiz.selectedSubjects && quiz.selectedSubjects.length > 0 && (
                      <span className={styles['history-quiz-subjects']}>
                        Disciplinas: {quiz.selectedSubjects.map(formatTitleCase).join(", ")}
                      </span>
                    )}
                  </div>
                  <div className={styles['history-quiz-item-footer']}>
                    <span className={styles['history-chevron']} aria-hidden="true">›</span>
                  </div>
                </div>
              </button>
              <button
                className={styles['history-discard-button']}
                onClick={() => setQuizToDiscard(quiz)}
                type="button"
              >
                Descartar simulado
              </button>
            </div>
          ))}
        </div>
      )}
      <ConfirmDialog
        open={quizToDiscard !== null}
        title="Descartar simulado?"
        message="O progresso deste simulado será removido permanentemente deste dispositivo."
        confirmLabel="Descartar"
        onConfirm={handleDiscardConfirm}
        onCancel={() => setQuizToDiscard(null)}
        danger
      />
    </main>
  );
} 
