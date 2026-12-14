"use client";
import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/authContext";
import { PublicRoute } from "@/components/PublicRoute";
import ThemeToggle from "@/components/ThemeToggle";
import styles from "./page.module.css";
import { IoLockClosed, IoMailOutline, IoEyeOutline, IoEyeOffOutline, IoAlertCircle } from "react-icons/io5";

type LoginFieldErrors = {
  email?: string;
  password?: string;
};

export default function LoginPage() {
  const { login, isLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();
    const nextFieldErrors: LoginFieldErrors = {};

    if (!trimmedEmail) {
      nextFieldErrors.email = "Informe seu e-mail.";
    } else if (!isValidEmail(trimmedEmail)) {
      nextFieldErrors.email = "Digite um e-mail válido.";
    }

    if (!trimmedPassword) {
      nextFieldErrors.password = "Digite sua senha.";
    }

    setFieldErrors(nextFieldErrors);
    setError("");

    if (nextFieldErrors.email || nextFieldErrors.password) {
      (nextFieldErrors.email ? emailInputRef : passwordInputRef).current?.focus();
      return;
    }

    const result = await login(trimmedEmail, trimmedPassword);

    if (!result.success) {
      setError(result.error || "Usuário ou senha inválidos. Verifique seus dados ou tente novamente mais tarde.");
    } else {
      router.push("/start");
    }
  };

  return (
    <PublicRoute>
      <main id="conteudo" className={styles.container}>
        <div className={styles.themeCorner}>
          <ThemeToggle />
        </div>
        <form className={styles.form} onSubmit={handleLogin} autoComplete="on" noValidate>
          <div className={styles.header}>
            <div className={styles.logoContainer}>
              <div className={styles.logo}>
                <IoLockClosed size={32} className={styles.logoIcon} aria-hidden="true" />
              </div>
            </div>
            <h1 className={styles.title}>Bem-vindo(a)</h1>
            <p className={styles.subtitle}>Entre na sua conta para continuar</p>
          </div>

          <div className={styles.inputContainer}>
            <label className={styles.inputLabel} htmlFor="email">Email</label>
            <div className={styles.inputWrapper}>
              <IoMailOutline size={20} className={styles.inputIcon} aria-hidden="true" />
              <input
                id="email"
                className={styles.input}
                type="email"
                placeholder="Digite seu email"
                value={email}
                ref={emailInputRef}
                onChange={e => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors(previous => ({ ...previous, email: undefined }));
                  if (error) setError("");
                }}
                autoComplete="email"
                required
                aria-invalid={fieldErrors.email ? true : undefined}
                aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
                onKeyDown={e => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    passwordInputRef.current?.focus();
                  }
                }}
              />
            </div>
            {fieldErrors.email && (
              <span id="login-email-error" className={styles.fieldError}>
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className={styles.inputContainer}>
            <label className={styles.inputLabel} htmlFor="password">Senha</label>
            <div className={styles.inputWrapper}>
              <IoLockClosed size={20} className={styles.inputIcon} aria-hidden="true" />
              <input
                id="password"
                className={styles.input}
                type={showPassword ? "text" : "password"}
                placeholder="Digite sua senha"
                value={password}
                onChange={e => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors(previous => ({ ...previous, password: undefined }));
                  if (error) setError("");
                }}
                autoComplete="current-password"
                ref={passwordInputRef}
                required
                aria-invalid={fieldErrors.password ? true : undefined}
                aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
              />
              <button
                type="button"
                className={styles.passwordToggle}
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                aria-pressed={showPassword}
                title={showPassword ? "Ocultar senha" : "Mostrar senha"}
              >
                {showPassword ? (
                  <IoEyeOffOutline size={20} aria-hidden="true" />
                ) : (
                  <IoEyeOutline size={20} aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <span id="login-password-error" className={styles.fieldError}>
                {fieldErrors.password}
              </span>
            )}
          </div>

          {error && (
            <div className={styles.errorContainer} role="alert">
              <IoAlertCircle size={16} className={styles.errorIcon} aria-hidden="true" />
              <span className={styles.error}>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className={styles.button}
            disabled={isLoading}
            aria-busy={isLoading}
          >
            {isLoading ? (
              <span className={styles.loading} role="status" aria-live="polite">Carregando...</span>
            ) : (
              <span className={styles.buttonText}>Entrar</span>
            )}
          </button>

          <div className={styles.divider}>
            <div className={styles.dividerLine} />
            <span className={styles.dividerText}>ou</span>
            <div className={styles.dividerLine} />
          </div>

          <div className={styles.registerContainer}>
            <span className={styles.registerText}>Não tem uma conta?</span>
            <Link href="/register" className={styles.registerLinkText}>
              Registre-se
            </Link>
          </div>

          <div className={styles.legalLinks}>
            <Link href="/privacy-policy" className={styles.legalLinkText}>
              Política de Privacidade
            </Link>
            <span> | </span>
            <Link href="/terms-of-service" className={styles.legalLinkText}>
              Termos de Uso
            </Link>
          </div>
        </form>
      </main>
    </PublicRoute>
  );
}
