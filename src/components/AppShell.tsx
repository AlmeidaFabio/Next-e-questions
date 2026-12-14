import { ReactNode } from "react";
import { Header } from "./Header";
import styles from "./AppShell.module.css";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <Header />
      <div className={styles.content}>{children}</div>
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerBrandBlock}>
            <p className={styles.footerBrand}>Edital em Questão</p>
            <p className={styles.footerDescription}>
              Simulados e acompanhamento de estudos para concursos públicos.
            </p>
          </div>
        </div>
        <p className={styles.footerCopy}>© 2026 Edital em Questão</p>
      </footer>
    </div>
  );
}
