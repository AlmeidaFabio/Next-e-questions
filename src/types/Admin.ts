export interface AdminEditalRef {
  id: number;
  title: string;
}

export interface AdminQuestionOption {
  id: number;
  text: string;
  is_correct: boolean;
}

export interface AdminQuestion {
  id: number;
  question: string;
  answer: string;
  topic: string;
  subject: string;
  explanation: string;
  options: AdminQuestionOption[];
  editais: AdminEditalRef[];
  created_at?: string | null;
  updated_at?: string | null;
}

export interface AdminQuestionListResponse {
  data: AdminQuestion[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from?: number | null;
  to?: number | null;
}

export interface AdminQuestionOptionInput {
  id?: number;
  text: string;
  is_correct: boolean;
}

export interface AdminQuestionPayload {
  question: string;
  subject: string;
  topic: string;
  explanation: string;
  options: AdminQuestionOptionInput[];
  edital_ids: number[];
}

export interface AdminImportEdital {
  title: string;
  description?: string | null;
}

export interface AdminImportOption {
  text: string;
  is_correct: boolean;
}

export interface AdminImportQuestion {
  question: string;
  answer?: string;
  subject: string;
  topic: string;
  explanation: string;
  options: AdminImportOption[];
  editais: string[];
}

export interface AdminImportPayload {
  version: 1;
  editais?: AdminImportEdital[];
  questions: AdminImportQuestion[];
}

export interface AdminImportError {
  index?: number | null;
  field?: string;
  message: string;
}

export interface AdminImportSkipped {
  index: number;
  question: string;
  reason: string;
}

export interface AdminImportSummary {
  questions_in_file: number;
  questions_to_import: number;
  questions_skipped: number;
  editais_to_create: number;
  subjects_to_create?: number;
  topics_to_create?: number;
  questions_imported?: number;
  editais_created?: number;
  subjects_created?: number;
  topics_created?: number;
}

export interface AdminImportSubjectToCreate {
  name: string;
  topics: string[];
}

export interface AdminImportResult {
  valid: boolean;
  message: string;
  summary: AdminImportSummary;
  errors: AdminImportError[];
  skipped: AdminImportSkipped[];
  editais_to_create: AdminImportEdital[];
  subjects_to_create?: AdminImportSubjectToCreate[];
}

export interface AdminQuestionFilters {
  search?: string;
  subject?: string;
  editalId?: number;
  page?: number;
  perPage?: number;
}

export type AdminBulkEditalAction = "add" | "remove" | "replace";

export interface AdminBulkQuestionFilters {
  search?: string;
  subject?: string;
  edital_id?: number;
}

export interface AdminBulkQuestionPayload {
  question_ids?: number[];
  all_filtered?: boolean;
  filters?: AdminBulkQuestionFilters;
  edital_action: AdminBulkEditalAction;
  edital_ids: number[];
}

export interface AdminBulkQuestionResponse {
  message: string;
  updated: number;
  edital_action: AdminBulkEditalAction;
}

export type AdminUserRole = "user" | "moderator" | "admin";

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: AdminUserRole;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface AdminUserListResponse {
  data: AdminUser[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from?: number | null;
  to?: number | null;
}

export interface AdminUserFilters {
  search?: string;
  role?: AdminUserRole | "";
  page?: number;
  perPage?: number;
}

export interface AdminTopic {
  id: number;
  name: string;
}

export interface AdminSubject {
  id: number;
  name: string;
  questions_count?: number | null;
  topics: AdminTopic[];
}

export interface AdminTaxonomyResponse {
  subjects: AdminSubject[];
}
