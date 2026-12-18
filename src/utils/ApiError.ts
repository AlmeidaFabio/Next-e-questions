import { ApiErrorType } from "@/types/ApiErrorType";

export interface ApiErrorDetails {
    message?: string;
    errors?: Record<string, string[]> | Array<{
      index?: number | null;
      field?: string;
      message?: string;
    }>;
    [key: string]: unknown;
}

class ApiError extends Error {
    constructor(
      public type: ApiErrorType,
      public status?: number,
      public originalError?: Error,
      public details?: ApiErrorDetails
    ) {
      super(`API Error: ${type} ${status ? `(${status})` : ''}`);
      this.name = 'ApiError';
    }
  }

  export default ApiError;
