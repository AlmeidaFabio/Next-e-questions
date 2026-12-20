import apiService from "./apiService";
import { authService } from "./authService";
import type {
  AdminImportPayload,
  AdminImportResult,
  AdminBulkQuestionPayload,
  AdminBulkQuestionResponse,
  AdminQuestion,
  AdminQuestionFilters,
  AdminQuestionListResponse,
  AdminQuestionPayload,
  AdminSubject,
  AdminTaxonomyResponse,
  AdminTopic,
  AdminUser,
  AdminUserFilters,
  AdminUserListResponse,
  AdminUserRole,
} from "@/types/Admin";
import type { Edital } from "@/types/Question";

async function getAdminToken(): Promise<string> {
  const token = await authService.getToken();

  if (!token) {
    throw new Error("Sua sessão expirou. Entre novamente para continuar.");
  }

  return token;
}

class AdminService {
  async listQuestions(filters: AdminQuestionFilters = {}): Promise<AdminQuestionListResponse> {
    const query = new URLSearchParams();

    if (filters.search?.trim()) query.set("search", filters.search.trim());
    if (filters.subject) query.set("subject", filters.subject);
    if (filters.editalId) query.set("edital_id", String(filters.editalId));
    query.set("page", String(filters.page ?? 1));
    query.set("per_page", String(filters.perPage ?? 20));

    return apiService.getAuthenticated<AdminQuestionListResponse>(
      `/admin/questions?${query.toString()}`,
      await getAdminToken()
    );
  }

  async getQuestion(id: number): Promise<AdminQuestion> {
    const response = await apiService.getAuthenticated<{ question: AdminQuestion }>(
      `/admin/questions/${id}`,
      await getAdminToken()
    );

    return response.question;
  }

  async createQuestion(payload: AdminQuestionPayload): Promise<AdminQuestion> {
    return apiService.post<AdminQuestion>(
      "/questions",
      payload as unknown as Record<string, unknown>,
      await getAdminToken()
    );
  }

  async updateQuestion(id: number, payload: AdminQuestionPayload): Promise<AdminQuestion> {
    return apiService.put<AdminQuestion>(
      `/questions/${id}`,
      payload as unknown as Record<string, unknown>,
      await getAdminToken()
    );
  }

  async bulkUpdateQuestions(payload: AdminBulkQuestionPayload): Promise<AdminBulkQuestionResponse> {
    return apiService.post<AdminBulkQuestionResponse>(
      "/admin/questions/bulk",
      payload as unknown as Record<string, unknown>,
      await getAdminToken()
    );
  }

  async deleteQuestion(id: number): Promise<void> {
    await apiService.deleteAuthenticated<void>(`/questions/${id}`, await getAdminToken());
  }

  async listEditais(): Promise<Edital[]> {
    return apiService.get<Edital[]>("/editais");
  }

  async createEdital(payload: { title: string; description?: string }): Promise<Edital> {
    return apiService.post<Edital>("/editais", payload, await getAdminToken());
  }

  async updateEdital(id: number, payload: { title: string; description?: string }): Promise<Edital> {
    return apiService.put<Edital>(`/editais/${id}`, payload, await getAdminToken());
  }

  async deleteEdital(id: number): Promise<void> {
    await apiService.deleteAuthenticated<void>(`/editais/${id}`, await getAdminToken());
  }

  async listSubjects(): Promise<string[]> {
    return apiService.get<string[]>("/subjects");
  }

  async getTaxonomy(): Promise<AdminTaxonomyResponse> {
    return apiService.getAuthenticated<AdminTaxonomyResponse>("/admin/taxonomy", await getAdminToken());
  }

  async createSubject(name: string): Promise<AdminSubject> {
    const response = await apiService.post<{ subject: AdminSubject }>(
      "/admin/subjects",
      { name },
      await getAdminToken()
    );
    return response.subject;
  }

  async updateSubject(id: number, name: string): Promise<AdminSubject> {
    const response = await apiService.put<{ subject: AdminSubject }>(
      `/admin/subjects/${id}`,
      { name },
      await getAdminToken()
    );
    return response.subject;
  }

  async deleteSubject(id: number): Promise<void> {
    await apiService.deleteAuthenticated<void>(`/admin/subjects/${id}`, await getAdminToken());
  }

  async createTopic(subjectId: number, name: string): Promise<AdminTopic> {
    const response = await apiService.post<{ topic: AdminTopic }>(
      `/admin/subjects/${subjectId}/topics`,
      { name },
      await getAdminToken()
    );
    return response.topic;
  }

  async updateTopic(id: number, name: string): Promise<AdminTopic> {
    const response = await apiService.put<{ topic: AdminTopic }>(
      `/admin/topics/${id}`,
      { name },
      await getAdminToken()
    );
    return response.topic;
  }

  async deleteTopic(id: number): Promise<void> {
    await apiService.deleteAuthenticated<void>(`/admin/topics/${id}`, await getAdminToken());
  }

  async listUsers(filters: AdminUserFilters = {}): Promise<AdminUserListResponse> {
    const query = new URLSearchParams();

    if (filters.search?.trim()) query.set("search", filters.search.trim());
    if (filters.role) query.set("role", filters.role);
    query.set("page", String(filters.page ?? 1));
    query.set("per_page", String(filters.perPage ?? 20));

    return apiService.getAuthenticated<AdminUserListResponse>(
      `/admin/users?${query.toString()}`,
      await getAdminToken()
    );
  }

  async updateUserRole(id: number, role: AdminUserRole): Promise<AdminUser> {
    const response = await apiService.put<{ user: AdminUser }>(
      `/admin/users/${id}/role`,
      { role },
      await getAdminToken()
    );
    return response.user;
  }

  async deleteUser(id: number): Promise<void> {
    await apiService.deleteAuthenticated<void>(`/admin/users/${id}`, await getAdminToken());
  }

  async previewImport(payload: AdminImportPayload): Promise<AdminImportResult> {
    return apiService.post<AdminImportResult>(
      "/admin/questions/import/preview",
      payload as unknown as Record<string, unknown>,
      await getAdminToken()
    );
  }

  async importQuestions(payload: AdminImportPayload): Promise<AdminImportResult> {
    return apiService.post<AdminImportResult>(
      "/admin/questions/import",
      payload as unknown as Record<string, unknown>,
      await getAdminToken()
    );
  }
}

const adminService = new AdminService();

export default adminService;
