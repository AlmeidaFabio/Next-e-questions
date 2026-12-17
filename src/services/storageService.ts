import { QuizState } from '@/types/QuizState';
import { UserStats, SavedQuiz, SubjectProgress } from '@/types/Storage';
import apiService from './apiService';
import { authService } from './authService';
import ApiError from '@/utils/ApiError';

const STORAGE_KEYS = {
  USER_STATS: 'user_stats',
  SAVED_QUIZZES: 'saved_quizzes',
  CURRENT_QUIZZES: 'current_quizzes',
} as const;

// Dados padrão
const defaultUserStats: UserStats = {
  totalQuizzes: 0,
  totalQuestions: 0,
  totalCorrect: 0,
  averageScore: 0,
  totalTimeSpent: 0,
  lastQuizDate: null,
  subjectsProgress: {},
};

// Funções auxiliares
const generateQuizId = (): string => {
  return `quiz_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

const calculateAverageScore = (totalCorrect: number, totalQuestions: number): number => {
  return totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
};

const getUserKey = (base: string, userId: string) => `${base}_${userId}`;
const emptyQuizPage = { data: [] as SavedQuiz[] };
const QUIZ_API_UNAVAILABLE_FOR_MS = 5 * 60 * 1000;

function quizApiUnavailableKey(userId: string): string {
  return `quiz_api_unavailable_${userId}`;
}

function isQuizApiTemporarilyUnavailable(userId: string): boolean {
  const key = quizApiUnavailableKey(userId);
  const unavailableAt = Number(localStorage.getItem(key));
  if (!unavailableAt) return false;
  if (Date.now() - unavailableAt < QUIZ_API_UNAVAILABLE_FOR_MS) return true;
  localStorage.removeItem(key);
  return false;
}

function markQuizApiTemporarilyUnavailable(userId: string, error: unknown): void {
  if (error instanceof ApiError && error.status === 404) {
    localStorage.setItem(quizApiUnavailableKey(userId), String(Date.now()));
  }
}

function readLocalStats(userId: string): UserStats {
  try {
    return JSON.parse(localStorage.getItem(getUserKey(STORAGE_KEYS.USER_STATS, userId)) || 'null') ?? defaultUserStats;
  } catch {
    return defaultUserStats;
  }
}

function readLocalQuizzes(userId: string): SavedQuiz[] {
  try {
    return JSON.parse(localStorage.getItem(getUserKey(STORAGE_KEYS.SAVED_QUIZZES, userId)) || '[]');
  } catch {
    return [];
  }
}

function writeLocalQuizzes(userId: string, quizzes: SavedQuiz[]): void {
  localStorage.setItem(getUserKey(STORAGE_KEYS.SAVED_QUIZZES, userId), JSON.stringify(quizzes));
}

function pendingKey(userId: string): string {
  return `pending_saved_quizzes_${userId}`;
}

function readPendingQuizzes(userId: string): SavedQuiz[] {
  try {
    return JSON.parse(localStorage.getItem(pendingKey(userId)) || '[]');
  } catch {
    return [];
  }
}

function writePendingQuizzes(userId: string, quizzes: SavedQuiz[]): void {
  localStorage.setItem(pendingKey(userId), JSON.stringify(quizzes));
}

function toApiQuiz(quiz: SavedQuiz): Record<string, unknown> {
  const answers = quiz.questions.map((question, index) => {
    const optionId = quiz.answerOptionIds?.[index];

    if (typeof optionId === 'number') {
      return optionId;
    }

    const selectedText = quiz.answers[index];
    if (selectedText === undefined || selectedText === null) {
      return null;
    }

    return question.options.find(option => option.text === selectedText)?.id ?? null;
  });

  return {
    id: quiz.id,
    date: quiz.date,
    questionIds: quiz.questions.map(question => question.id),
    answers,
    timeSpent: quiz.timeSpent,
  };
}

// Serviço de Storage
export class StorageService {
  private static quizWriteQueues = new Map<string, Promise<void>>();

  private static runQuizWrite(userId: string, operation: () => Promise<void>): Promise<void> {
    const previous = this.quizWriteQueues.get(userId) ?? Promise.resolve();
    const result = previous.catch(() => undefined).then(operation);
    const tail = result.catch(() => undefined);
    this.quizWriteQueues.set(userId, tail);

    void tail.finally(() => {
      if (this.quizWriteQueues.get(userId) === tail) {
        this.quizWriteQueues.delete(userId);
      }
    });

    return result;
  }

  // Carregar dados do usuário
  static async loadUserStats(userId: string): Promise<UserStats> {
    try {
      const token = await authService.getToken();
      if (token && !isQuizApiTemporarilyUnavailable(userId)) {
        await this.syncPendingQuizzes(userId, token);
        if (isQuizApiTemporarilyUnavailable(userId)) return readLocalStats(userId);
        await this.migrateLegacyQuizzes(userId, token);
        if (readPendingQuizzes(userId).length > 0) {
          return readLocalStats(userId);
        }
        const stats = await apiService.getAuthenticated<UserStats>('/stats', token);
        await this.saveUserStats(userId, stats);
        return stats;
      }
      const key = getUserKey(STORAGE_KEYS.USER_STATS, userId);
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : defaultUserStats;
    } catch (error) {
      markQuizApiTemporarilyUnavailable(userId, error);
      return readLocalStats(userId);
    }
  }

  // Salvar dados do usuário
  static async saveUserStats(userId: string, stats: UserStats): Promise<void> {
    try {
      const key = getUserKey(STORAGE_KEYS.USER_STATS, userId);
      localStorage.setItem(key, JSON.stringify(stats));
    } catch (error) {
      console.error('Error saving user stats:', error);
    }
  }

  // Carregar quizzes salvos
  static async loadSavedQuizzes(userId: string): Promise<SavedQuiz[]> {
    try {
      const token = await authService.getToken();
      if (token && !isQuizApiTemporarilyUnavailable(userId)) {
        await this.syncPendingQuizzes(userId, token);
        if (isQuizApiTemporarilyUnavailable(userId)) return readLocalQuizzes(userId);
        await this.migrateLegacyQuizzes(userId, token);
        const response = await apiService.getAuthenticated<{ data?: SavedQuiz[] }>(
          '/quizzes?per_page=100', token
        );
        const remoteQuizzes = response.data ?? emptyQuizPage.data;
        const pending = readPendingQuizzes(userId);
        const remoteIds = new Set(remoteQuizzes.map(quiz => quiz.id));
        const quizzes = [...pending.filter(quiz => !remoteIds.has(quiz.id)), ...remoteQuizzes];
        writeLocalQuizzes(userId, quizzes);
        return quizzes;
      }
      const key = getUserKey(STORAGE_KEYS.SAVED_QUIZZES, userId);
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      markQuizApiTemporarilyUnavailable(userId, error);
      return readLocalQuizzes(userId);
    }
  }

  // Salvar quiz
  static async saveQuiz(userId: string, quizState: QuizState): Promise<void> {
    try {
      const savedQuizzes = readLocalQuizzes(userId);
      const questionsWithFeedback = quizState.questions.map((question, index) => {
        const result = quizState.results?.[index];

        return {
          ...question,
          answer: result?.correctAnswer ?? question.answer,
          explanation: result?.explanation ?? question.explanation,
        };
      });
      const newQuiz: SavedQuiz = {
        id: quizState.id || generateQuizId(),
        date: new Date().toISOString(),
        questions: questionsWithFeedback,
        answers: quizState.answers,
        answerOptionIds: quizState.answerOptionIds ?? {},
        score: quizState.score,
        totalQuestions: quizState.questions.length,
        subjects: quizState.selectedSubjects,
        timeSpent: quizState.elapsedTime,
      };
      const alreadySaved = savedQuizzes.some(quiz => quiz.id === newQuiz.id);
      const updatedQuizzes = [newQuiz, ...savedQuizzes.filter(quiz => quiz.id !== newQuiz.id)].slice(0, 100);
      writeLocalQuizzes(userId, updatedQuizzes);
      const pending = readPendingQuizzes(userId).filter(quiz => quiz.id !== newQuiz.id);
      writePendingQuizzes(userId, [newQuiz, ...pending]);

      const token = await authService.getToken();
      if (token && !isQuizApiTemporarilyUnavailable(userId)) {
        try {
          await this.syncPendingQuizzes(userId, token);
          if (isQuizApiTemporarilyUnavailable(userId)) {
            if (!alreadySaved) await this.updateUserStatsLocally(userId, newQuiz);
            return;
          }
          await this.migrateLegacyQuizzes(userId, token);
        } catch (error) {
          markQuizApiTemporarilyUnavailable(userId, error);
          if (!alreadySaved) await this.updateUserStatsLocally(userId, newQuiz);
        }
      } else if (!alreadySaved) {
        await this.updateUserStatsLocally(userId, newQuiz);
      }
    } catch (error) {
      console.error('Error saving quiz:', error);
    }
  }

  static async deleteSavedQuiz(userId: string, quizId: string): Promise<void> {
    const token = await authService.getToken();
    if (token && !isQuizApiTemporarilyUnavailable(userId)) {
      try {
        await apiService.deleteAuthenticated(`/quizzes/${encodeURIComponent(quizId)}`, token);
      } catch (error) {
        markQuizApiTemporarilyUnavailable(userId, error);
        if (!(error instanceof ApiError && error.status === 404)) throw error;
      }
    }
    writeLocalQuizzes(userId, readLocalQuizzes(userId).filter(quiz => quiz.id !== quizId));
    writePendingQuizzes(userId, readPendingQuizzes(userId).filter(quiz => quiz.id !== quizId));
  }

  private static async migrateLegacyQuizzes(userId: string, token: string): Promise<void> {
    return this.runQuizWrite(userId, () => this.performMigrateLegacyQuizzes(userId, token));
  }

  private static async performMigrateLegacyQuizzes(userId: string, token: string): Promise<void> {
    const migrationKey = `saved_quizzes_migrated_${userId}`;
    if (localStorage.getItem(migrationKey) === 'true') return;

    const quizzes = readLocalQuizzes(userId);
    for (const quiz of quizzes) {
      await apiService.post<SavedQuiz>('/quizzes', toApiQuiz(quiz), token);
    }
    localStorage.setItem(migrationKey, 'true');
  }

  private static async syncPendingQuizzes(userId: string, token: string): Promise<void> {
    return this.runQuizWrite(userId, () => this.performSyncPendingQuizzes(userId, token));
  }

  private static async performSyncPendingQuizzes(userId: string, token: string): Promise<void> {
    for (const quiz of readPendingQuizzes(userId)) {
      await apiService.post<SavedQuiz>('/quizzes', toApiQuiz(quiz), token);
      writePendingQuizzes(userId, readPendingQuizzes(userId).filter(item => item.id !== quiz.id));
    }
  }

  // Carregar todos os simulados em andamento
  static async loadCurrentQuizzes(userId: string): Promise<Partial<QuizState>[]> {
    try {
      const key = getUserKey(STORAGE_KEYS.CURRENT_QUIZZES, userId);
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error loading current quizzes:', error);
      return [];
    }
  }

  // Salvar ou atualizar um simulado em andamento
  static async saveCurrentQuiz(userId: string, quizState: Partial<QuizState>): Promise<void> {
    try {
      const key = getUserKey(STORAGE_KEYS.CURRENT_QUIZZES, userId);
      const quizzes: Partial<QuizState>[] = await this.loadCurrentQuizzes(userId);
      if (!quizState.id) throw new Error('QuizState precisa de id para salvar em andamento');
      const idx = quizzes.findIndex(q => q.id === quizState.id);
      if (idx !== -1) {
        quizzes[idx] = quizState;
      } else {
        quizzes.unshift(quizState);
      }
      localStorage.setItem(key, JSON.stringify(quizzes));
    } catch (error) {
      console.error('Error saving current quiz:', error);
    }
  }

  // Versão síncrona usada em pagehide e gravações periódicas do cronômetro.
  static saveCurrentQuizSync(userId: string, quizState: Partial<QuizState>): void {
    try {
      if (!quizState.id) return;
      const key = getUserKey(STORAGE_KEYS.CURRENT_QUIZZES, userId);
      const raw = localStorage.getItem(key);
      const quizzes: Partial<QuizState>[] = raw ? JSON.parse(raw) : [];
      const idx = quizzes.findIndex(quiz => quiz.id === quizState.id);
      if (idx !== -1) {
        quizzes[idx] = quizState;
      } else {
        quizzes.unshift(quizState);
      }
      localStorage.setItem(key, JSON.stringify(quizzes));
    } catch (error) {
      console.error('Error saving current quiz synchronously:', error);
    }
  }

  // Remover um simulado em andamento
  static async removeCurrentQuiz(userId: string, quizId: string): Promise<void> {
    try {
      const key = getUserKey(STORAGE_KEYS.CURRENT_QUIZZES, userId);
      const quizzes: Partial<QuizState>[] = await this.loadCurrentQuizzes(userId);
      const filtered = quizzes.filter(q => q.id !== quizId);
      localStorage.setItem(key, JSON.stringify(filtered));
    } catch (error) {
      console.error('Error removing current quiz:', error);
    }
  }

  // Limpar todos os simulados em andamento
  static async clearAllCurrentQuizzes(userId: string): Promise<void> {
    try {
      const key = getUserKey(STORAGE_KEYS.CURRENT_QUIZZES, userId);
      localStorage.removeItem(key);
    } catch (error) {
      console.error('Error clearing all current quizzes:', error);
    }
  }

  // Limpar todos os simulados em andamento (alias para compatibilidade)
  static async clearCurrentQuiz(userId: string): Promise<void> {
    return this.clearAllCurrentQuizzes(userId);
  }

  // Atualizar estatísticas do usuário
  private static async updateUserStatsLocally(userId: string, quiz: SavedQuiz): Promise<void> {
    try {
      const currentStats = await this.loadUserStats(userId);
      const newTotalQuizzes = currentStats.totalQuizzes + 1;
      const newTotalQuestions = currentStats.totalQuestions + quiz.totalQuestions;
      const newTotalCorrect = currentStats.totalCorrect + quiz.score;
      const newTotalTimeSpent = currentStats.totalTimeSpent + quiz.timeSpent;
      const updatedStats: UserStats = {
        ...currentStats,
        totalQuizzes: newTotalQuizzes,
        totalQuestions: newTotalQuestions,
        totalCorrect: newTotalCorrect,
        averageScore: calculateAverageScore(newTotalCorrect, newTotalQuestions),
        totalTimeSpent: newTotalTimeSpent,
        lastQuizDate: quiz.date,
        subjectsProgress: this.updateSubjectProgress(currentStats.subjectsProgress, quiz),
      };
      await this.saveUserStats(userId, updatedStats);
    } catch (error) {
      markQuizApiTemporarilyUnavailable(userId, error);
      await this.saveUserStats(userId, readLocalStats(userId));
    }
  }

  // Atualizar progresso por assunto
  private static updateSubjectProgress(
    currentProgress: Record<string, SubjectProgress>,
    quiz: SavedQuiz
  ): Record<string, SubjectProgress> {
    const updatedProgress = { ...currentProgress };

    quiz.subjects.forEach(subject => {
      const subjectQuestions = quiz.questions.filter(q => q.subject === subject).length;
      const subjectCorrect = quiz.questions
        .filter(q => q.subject === subject)
        .reduce((acc, q) => {
          const questionIndex = quiz.questions.indexOf(q);
          const userAnswer = quiz.answers[questionIndex];
          return acc + (userAnswer === q.answer ? 1 : 0);
        }, 0);

      if (updatedProgress[subject]) {
        const current = updatedProgress[subject];
        const newTotalQuestions = current.totalQuestions + subjectQuestions;
        const newTotalCorrect = current.correctAnswers + subjectCorrect;
        
        updatedProgress[subject] = {
          totalQuestions: newTotalQuestions,
          correctAnswers: newTotalCorrect,
          averageScore: calculateAverageScore(newTotalCorrect, newTotalQuestions),
          lastQuizDate: quiz.date,
        };
      } else {
        updatedProgress[subject] = {
          totalQuestions: subjectQuestions,
          correctAnswers: subjectCorrect,
          averageScore: calculateAverageScore(subjectCorrect, subjectQuestions),
          lastQuizDate: quiz.date,
        };
      }
    });

    return updatedProgress;
  }

  // Limpar todos os dados do usuário
  static async clearAllData(userId: string): Promise<void> {
    try {
      Object.keys(localStorage).forEach(key => {
        if (key.includes(userId)) {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.error('Error clearing all data:', error);
    }
  }
} 
