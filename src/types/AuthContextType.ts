import { User } from "@/services/authService";

export interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isInitialized: boolean;
    isAuthenticated: () => boolean;
    login: (email: string, password: string) => Promise<{
      success: boolean;
      error?: string;
    }>;
    logout: () => Promise<void>;
    deleteAccount: () => Promise<{ success: boolean; error?: string }>;
    register: (name: string, email: string, password: string, password_confirmation: string) => Promise<{
      success: boolean;
      error?: string;
    }>;
  }
