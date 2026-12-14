import styles from "./AuthLoading.module.css";

interface AuthLoadingProps {
  message?: string;
}

export function AuthLoading({ message = "Verificando autenticação..." }: AuthLoadingProps) {
  return (
    <main id="conteudo" className={styles.container} aria-busy="true">
      <div className={styles.card} role="status" aria-live="polite">
        <span className={styles.spinner} aria-hidden="true" />
        <p className={styles.message}>{message}</p>
      </div>
    </main>
  );
} 
