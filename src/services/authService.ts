const API_URL = process.env.NEXT_PUBLIC_API_URL;

export interface User {
  id: string;
  name: string;
  email: string;
  role?: 'user' | 'admin' | 'moderator';
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface RegisterResponse {
  success: boolean;
  message?: string;
  user: User;
  token: string;
}

interface AuthErrorResponse {
  message?: string;
  errors?: Record<string, string[]>;
}

// Função auxiliar para verificar se estamos no cliente
function isClient() {
  return typeof window !== 'undefined';
}

// Função auxiliar para acessar localStorage com segurança
function getLocalStorageItem(key: string): string | null {
  if (!isClient()) return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function setLocalStorageItem(key: string, value: string): void {
  if (!isClient()) return;
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    console.error('Erro ao salvar no localStorage:', error);
  }
}

function removeLocalStorageItem(key: string): void {
  if (!isClient()) return;
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error('Erro ao remover do localStorage:', error);
  }
}

class AuthService {
  async login(email: string, password: string): Promise<User> {
    let response: Response;

    try {
      response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
    } catch {
      throw new Error('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
    }

    const body = await response.json().catch(() => ({})) as AuthErrorResponse & Partial<AuthResponse>;

    if (!response.ok) {
      if (response.status === 422) {
        throw new Error('E-mail ou senha inválidos.');
      }
      if (response.status === 429) {
        throw new Error('Muitas tentativas. Aguarde alguns minutos e tente novamente.');
      }
      throw new Error(body.message || 'Não foi possível entrar. Tente novamente.');
    }

    if (!body.token || !body.user) {
      throw new Error('Resposta inválida do servidor. Tente novamente.');
    }

    setLocalStorageItem('@token', body.token);
    setLocalStorageItem('@user', JSON.stringify(body.user));
    return body.user;
  }

  async register(name: string, email: string, password: string, password_confirmation: string): Promise<User> {
    let response: Response;

    try {
      response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ name, email, password, password_confirmation }),
      });
    } catch {
      throw new Error('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
    }

    const body = await response.json().catch(() => ({})) as AuthErrorResponse & Partial<RegisterResponse>;

    if (!response.ok) {
      if (response.status === 422 && body.errors?.email?.some(message => message.toLowerCase().includes('taken'))) {
        throw new Error('Este email já está cadastrado. Tente entrar ou use outro email.');
      }
      if (response.status === 422 && body.errors?.password?.length) {
        throw new Error('A senha precisa ter pelo menos 8 caracteres e coincidir com a confirmação.');
      }
      if (response.status === 429) {
        throw new Error('Muitas tentativas. Aguarde alguns minutos e tente novamente.');
      }
      const message = Object.values(body.errors ?? {}).flat()[0] ?? body.message;
      throw new Error(message || 'Não foi possível criar a conta. Tente novamente.');
    }

    if (!body.token || !body.user) {
      throw new Error('Resposta inválida do servidor. Tente novamente.');
    }

    setLocalStorageItem('@token', body.token);
    setLocalStorageItem('@user', JSON.stringify(body.user));
    return body.user;
  }

  async getAuthenticatedUser(): Promise<User | null> {
    const token = await this.getToken();
    if (!token) return null;
    
    try {
      const response = await fetch(`${API_URL}/user`, {
        headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' },
      });
      
      if (response.status === 401) {
        // Token expirado ou inválido
        await this.logout();
        return null;
      }
      
      if (!response.ok) return null;
      const user: User = await response.json();
      setLocalStorageItem('@user', JSON.stringify(user));
      return user;
    } catch {
      return null;
    }
  }

  async logout() {
    try {
      const token = await this.getToken();
      if (token) {
        // Tentar fazer logout no servidor
        await fetch(`${API_URL}/auth/logout`, {
          method: 'POST',
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
        });
      }
    } catch {
      // Ignorar erros de logout no servidor
    } finally {
      // Sempre limpar o localStorage
      removeLocalStorageItem('@token');
      removeLocalStorageItem('@user');
    }
  }

  async deleteAccount(): Promise<void> {
    const token = await this.getToken();

    if (!token) {
      throw new Error('Sessão expirada. Entre novamente para excluir a conta.');
    }

    let response: Response;

    try {
      response = await fetch(`${API_URL}/account`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' },
      });
    } catch {
      throw new Error('Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.');
    }

    if (!response.ok) {
      const body = await response.json().catch(() => ({})) as AuthErrorResponse;
      if (response.status === 401) {
        this.clearAuthData();
        throw new Error('Sua sessão expirou. Entre novamente e tente excluir a conta.');
      }
      throw new Error(body.message || 'Não foi possível excluir a conta agora. Tente novamente.');
    }

    this.clearAuthData();
  }

  async getCurrentUser(): Promise<User | null> {
    // Primeiro verificar se há dados no localStorage
    const cachedUser = getLocalStorageItem('@user');
    const token = getLocalStorageItem('@token');
    
    if (!token || !cachedUser) {
      return null;
    }

    try {
      // Parsear dados do cache
      const user = JSON.parse(cachedUser);
      
      // Retornar usuário do cache imediatamente
      // A validação será feita apenas quando necessário (ex: ao fazer requisições)
      return user;
    } catch (error) {
      // Erro ao parsear dados do localStorage
      console.error('Erro ao parsear dados do localStorage:', error);
      removeLocalStorageItem('@user');
      return null;
    }
  }

  async getToken(): Promise<string | null> {
    return getLocalStorageItem('@token');
  }

  async validateToken(): Promise<boolean> {
    const token = await this.getToken();
    if (!token) return false;

    try {
      const response = await fetch(`${API_URL}/auth/validate`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' },
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  // Método para verificar se o usuário está autenticado sem fazer requisição ao servidor
  isAuthenticated(): boolean {
    const token = getLocalStorageItem('@token');
    const user = getLocalStorageItem('@user');
    return !!(token && user);
  }

  // Método para limpar dados de autenticação
  clearAuthData() {
    removeLocalStorageItem('@token');
    removeLocalStorageItem('@user');
  }
}

export const authService = new AuthService(); 
