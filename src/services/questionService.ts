import { AnswerResult, Question } from '@/types/Question';
import apiService from './apiService';

export type StartQuizParams = {
  editalId?: number | null;
  subjects?: string[];
  questionCount: number;
};

export class QuestionService {
  async fetchSubjects(): Promise<string[]> {
    const subjects = await apiService.get<string[]>('/subjects');
    return Array.isArray(subjects) ? subjects : [];
  }

  async startQuiz(params: StartQuizParams, token: string): Promise<Question[]> {
    const response = await apiService.post<{ questions: Question[] }>('/quizzes/start', params, token);
    return Array.isArray(response.questions) ? response.questions : [];
  }

  async checkAnswer(questionId: number, optionId: number, token: string): Promise<AnswerResult> {
    return apiService.post<AnswerResult>(`/questions/${questionId}/check`, { optionId }, token);
  }
}

const questionService = new QuestionService();

export default questionService;
