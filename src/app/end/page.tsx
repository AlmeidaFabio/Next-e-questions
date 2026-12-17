"use client";
import React, { ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FaCheckCircle, FaClock, FaListAlt, FaRedoAlt, FaSmile, FaThumbsUp, FaTimesCircle, FaTrophy } from 'react-icons/fa';
import { useQuiz } from '@/hooks/useQuiz';
import { useRetryQuiz } from '@/hooks/useRetryQuiz';
import { useAuth } from '@/contexts/authContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AppShell } from '@/components/AppShell';
import { StorageService } from '@/services/storageService';
import { formatTime } from '@/utils/timeUtils';
import styles from './end.module.css';

export default function EndPage() {
  return (
    <ProtectedRoute>
      <AppShell>
        <EndContent />
      </AppShell>
    </ProtectedRoute>
  );
}

function EndContent() {
  const router = useRouter();
  const { state, dispatch } = useQuiz();
  const startRetry = useRetryQuiz();
  const { user } = useAuth();
  const [isRetrying, setIsRetrying] = useState(false);
  
  // Calculate quiz statistics
  const totalQuestions = state.questions.length;
  const correctAnswers = state.score;
  const wrongAnswers = totalQuestions - correctAnswers;
  const wrongQuestions = state.questions.filter((question, index) => {
    const result = state.results?.[index];
    if (result) return !result.correct;

    const selected = state.answers[index];
    return selected !== undefined && question.answer !== undefined && selected !== question.answer;
  });
  const percentage = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;
  
  // Get performance level and message
  const getPerformanceData = () => {
    if (percentage >= 90) return { level: 'Excelente', icon: <FaTrophy />, color: '#15803d', message: 'Parabéns! Performance excepcional!' };
    if (percentage >= 70) return { level: 'Muito Bom', icon: <FaThumbsUp />, color: '#1d4ed8', message: 'Ótimo trabalho! Continue assim!' };
    if (percentage >= 50) return { level: 'Bom', icon: <FaSmile />, color: '#b45309', message: 'Bom resultado! Pode melhorar ainda mais!' };
    return { level: 'Precisa Melhorar', icon: <FaRedoAlt />, color: '#b91c1c', message: 'Não desista! A prática faz a perfeição!' };
  };

  const performanceData = getPerformanceData();

  // Save quiz effect
  useEffect(() => {
    if (
      state.finished &&
      state.questions.length > 0 &&
      Object.keys(state.answers).length === state.questions.length
    ) {
      const saveQuiz = async () => {
        if (!user?.id) return;
        try {
          await StorageService.saveQuiz(user.id, state);
        } catch (error) {
          console.error('Error saving quiz:', error);
        }
      };
      saveQuiz();
    }
  }, [state.finished, state.questions.length, state.answers, state, user]);

  async function handleNewGame() {
    dispatch({ type: 'RESET_QUIZ', payload: { questions: [] } });
    if (user?.id && state.id) {
      await StorageService.removeCurrentQuiz(user.id, state.id);
    }
    router.push('/start');
  }

  function handleViewHistory() {
    router.push('/history');
  }

  function handleViewStats() {
    router.push('/stats');
  }

  async function handleReviewAnswers() {
    if (!state.id) return;

    if (user?.id) {
      await StorageService.saveQuiz(user.id, state);
    }

    router.push(`/quiz-details?id=${encodeURIComponent(state.id)}`);
  }

  async function handleRetryWrong() {
    if (wrongQuestions.length === 0 || isRetrying) return;
    setIsRetrying(true);

    const previousQuizId = state.id;

    try {
      if (user?.id) {
        await StorageService.saveQuiz(user.id, state);
        if (previousQuizId) {
          await StorageService.removeCurrentQuiz(user.id, previousQuizId);
        }
      }

      const started = startRetry(wrongQuestions, state.quizMode);
      if (!started) setIsRetrying(false);
    } catch {
      setIsRetrying(false);
    }
  }

  if (totalQuestions === 0) {
    return (
      <main id="conteudo" className={styles.container}>
        <div className={styles.content}>
          <div className={styles.header}>
            <h1 className={styles.title}>Nenhum simulado finalizado</h1>
            <p className={styles.performanceMessage}>
              Monte um simulado para ver seu resultado aqui.
            </p>
          </div>
          <div className={styles.actionButtons}>
            <button className={styles.primaryButton} onClick={() => router.push('/start')} type="button">
              Novo Simulado
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main id="conteudo" className={styles.container}>
      <div className={styles.content}>
        {/* Header Section */}
        <div className={styles.header}>
          <span className={styles.emoji} aria-hidden="true">{performanceData.icon}</span>
          <h1 className={styles.title}>Simulado Finalizado!</h1>
          <div className={styles.performanceBadge} style={{ backgroundColor: performanceData.color }}>
            <span className={styles.performanceText}>{performanceData.level}</span>
          </div>
          <p className={styles.performanceMessage}>{performanceData.message}</p>
        </div>

        {/* Score Circle */}
        <div className={styles.scoreCircle} style={{ borderColor: performanceData.color }}>
          <div className={styles.scoreContent}>
            <span className={styles.scorePercentage}>{percentage}%</span>
            <span className={styles.scoreText}>de acerto</span>
          </div>
        </div>

        {/* Stats Grid */}
        <div className={styles.statsGrid}>
          <StatCard label="Questões" value={totalQuestions} icon={<FaListAlt />} />
          <StatCard label="Acertos" value={correctAnswers} icon={<FaCheckCircle />} />
          <StatCard label="Erros" value={wrongAnswers} icon={<FaTimesCircle />} />
          <StatCard label="Tempo" value={formatTime(state.elapsedTime)} icon={<FaClock />} />
        </div>

        {/* Action Buttons */}
        <div className={styles.actionButtons}>
          <button className={styles.primaryButton} onClick={handleNewGame} type="button">
            Novo Simulado
          </button>
          <button className={styles.secondaryButton} onClick={handleReviewAnswers} type="button">
            Revisar respostas
          </button>
          {wrongQuestions.length > 0 && (
            <button
              className={styles.retryButton}
              onClick={handleRetryWrong}
              disabled={isRetrying}
              type="button"
            >
              <FaRedoAlt aria-hidden="true" />
              {isRetrying ? "Preparando..." : "Refazer erradas"}
            </button>
          )}
          <button className={styles.secondaryButton} onClick={handleViewStats} type="button">
            Ver Estatísticas
          </button>
          <button className={styles.secondaryButton} onClick={handleViewHistory} type="button">
            Histórico
          </button>
        </div>
      </div>
    </main>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string | number; icon: ReactNode }) {
  return (
    <div className={styles.statCard}>
      <span className={styles.statIcon} aria-hidden="true">{icon}</span>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  );
}
