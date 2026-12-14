"use client";
import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/authContext";
import { PublicRoute } from "@/components/PublicRoute";
import ThemeToggle from "@/components/ThemeToggle";
import styles from "../login/page.module.css";
import { IoLockClosed, IoMailOutline, IoEyeOutline, IoEyeOffOutline, IoAlertCircle, IoPersonOutline } from "react-icons/io5";

type RegisterFieldErrors = {
  name?: string;
  email?: string;
  password?: string;
  passwordConfirmation?: string;
};

export default function RegisterPage() {
  const { register, isLoading } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirmation, setShowPasswordConfirmation] = useState(false);
  const router = useRouter();
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const passwordConfirmationInputRef = useRef<HTMLInputElement>(null);

  const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const clearFieldError = (field: keyof RegisterFieldErrors) => {
    setFieldErrors(previous => ({ ...previous, [field]: undefined }));
    if (error) setError("");
  };

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const nextFieldErrors: RegisterFieldErrors = {};

    if (!trimmedName) {
      nextFieldErrors.name = "Informe seu nome.";
    }

    if (!trimmedEmail) {
      nextFieldErrors.email = "Informe seu e-mail.";
    } else if (!isValidEmail(trimmedEmail)) {
      nextFieldErrors.email = "Digite um e-mail válido.";
    }

    if (!password) {
      nextFieldErrors.password = "Crie uma senha.";
    } else if (password.length < 8) {
      nextFieldErrors.password = "A senha deve ter pelo menos 8 caracteres.";
    }

    if (!passwordConfirmation) {
      nextFieldErrors.passwordConfirmation = "Confirme sua senha.";
    } else if (password !== passwordConfirmation) {
      nextFieldErrors.passwordConfirmation = "As senhas não coincidem.";
    }

    setFieldErrors(nextFieldErrors);
    setError("");

    if (Object.keys(nextFieldErrors).length > 0) {
      const fieldOrder: Array<[keyof RegisterFieldErrors, React.RefObject<HTMLInputElement | null>]> = [
        ["name", nameInputRef],
        ["email", emailInputRef],
        ["password", passwordInputRef],
        ["passwordConfirmation", passwordConfirmationInputRef],
      ];
      const firstInvalidField = fieldOrder.find(([field]) => nextFieldErrors[field]);
      firstInvalidField?.[1].current?.focus();
      return;
    }

    const result = await register(trimmedName, trimmedEmail, password, passwordConfirmation);

    if (!result.success) {
      setError(result.error || "Não foi possível criar a conta. Tente novamente.");
      return;
    }

    router.push("/");
  };

  return (
    <PublicRoute>
      <main id="conteudo" className={styles.container}>
        <div className={styles.themeCorner}>
          <ThemeToggle />
        </div>
        <form className={styles.form} onSubmit={handleRegister} autoComplete="on" noValidate>
          <div className={styles.header}>
            <div className={styles.logoContainer}>
              <div className={styles.logo}>
                <IoPersonOutline size={32} className={styles.logoIcon} aria-hidden="true" />
              </div>
            </div>
            <h1 className={styles.title}>Criar conta</h1>
            <p className={styles.subtitle}>Preencha os campos para se registrar</p>
          </div>

          <div className={styles.inputContainer}>
            <label className={styles.inputLabel} htmlFor="name">Nome</label>
            <div className={styles.inputWrapper}>
              <IoPersonOutline size={20} className={styles.inputIcon} aria-hidden="true" />
              <input
                id="name"
                className={styles.input}
                type="text"
                placeholder="Digite seu nome"
                value={name}
                ref={nameInputRef}
                onChange={e => {
                  setName(e.target.value);
                  clearFieldError("name");
                }}
                autoComplete="name"
                required
                aria-invalid={fieldErrors.name ? true : undefined}
                aria-describedby={fieldErrors.name ? "register-name-error" : undefined}
                onKeyDown={e => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    emailInputRef.current?.focus();
                  }
                }}
              />
            </div>
            {fieldErrors.name && (
              <span id="register-name-error" className={styles.fieldError}>
                {fieldErrors.name}
              </span>
            )}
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
                  clearFieldError("email");
                }}
                autoComplete="email"
                required
                aria-invalid={fieldErrors.email ? true : undefined}
                aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
                onKeyDown={e => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    passwordInputRef.current?.focus();
                  }
                }}
              />
            </div>
            {fieldErrors.email && (
              <span id="register-email-error" className={styles.fieldError}>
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
                  clearFieldError("password");
                }}
                autoComplete="new-password"
                ref={passwordInputRef}
                minLength={8}
                required
                aria-invalid={fieldErrors.password ? true : undefined}
                aria-describedby={
                  [fieldErrors.password ? "register-password-error" : null, "register-password-hint"]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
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
            <span id="register-password-hint" className={styles.fieldHint}>
              Use pelo menos 8 caracteres.
            </span>
            {fieldErrors.password && (
              <span id="register-password-error" className={styles.fieldError}>
                {fieldErrors.password}
              </span>
            )}
          </div>

          <div className={styles.inputContainer}>
            <label className={styles.inputLabel} htmlFor="passwordConfirmation">Confirmar senha</label>
            <div className={styles.inputWrapper}>
              <IoLockClosed size={20} className={styles.inputIcon} aria-hidden="true" />
              <input
                id="passwordConfirmation"
                className={styles.input}
                type={showPasswordConfirmation ? "text" : "password"}
                placeholder="Confirme sua senha"
                value={passwordConfirmation}
                onChange={e => {
                  setPasswordConfirmation(e.target.value);
                  clearFieldError("passwordConfirmation");
                }}
                autoComplete="new-password"
                ref={passwordConfirmationInputRef}
                required
                aria-invalid={fieldErrors.passwordConfirmation ? true : undefined}
                aria-describedby={
                  fieldErrors.passwordConfirmation ? "register-password-confirmation-error" : undefined
                }
              />
              <button
                type="button"
                className={styles.passwordToggle}
                onClick={() => setShowPasswordConfirmation(!showPasswordConfirmation)}
                aria-label={showPasswordConfirmation ? "Ocultar confirmação de senha" : "Mostrar confirmação de senha"}
                aria-pressed={showPasswordConfirmation}
                title={showPasswordConfirmation ? "Ocultar confirmação de senha" : "Mostrar confirmação de senha"}
              >
                {showPasswordConfirmation ? (
                  <IoEyeOffOutline size={20} aria-hidden="true" />
                ) : (
                  <IoEyeOutline size={20} aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.passwordConfirmation && (
              <span id="register-password-confirmation-error" className={styles.fieldError}>
                {fieldErrors.passwordConfirmation}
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
              <span className={styles.buttonText}>Registrar</span>
            )}
          </button>

          <div className={styles.divider}>
            <div className={styles.dividerLine} />
            <span className={styles.dividerText}>ou</span>
            <div className={styles.dividerLine} />
          </div>

          <div className={styles.registerContainer}>
            <span className={styles.registerText}>Já tem uma conta?</span>
            <Link href="/login" className={styles.registerLinkText}>
              Entrar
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
