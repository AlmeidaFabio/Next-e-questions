"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import AdminQuestionForm from "@/components/admin/AdminQuestionForm";
import styles from "../../admin.module.css";

export default function AdminEditQuestionPage() {
  const params = useParams<{ id: string }>();
  const questionId = Number(params.id);
  const isValidId = Number.isInteger(questionId) && questionId > 0;

  return (
    <main id="conteudo" className={styles.adminMain}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>
            <Link href="/admin/questoes" className={styles.breadcrumbLink}>Questões</Link>
            {" / "}editar questão
          </p>
          <h1 className={styles.pageTitle}>Editar questão</h1>
          <p className={styles.pageDescription}>
            Atualize o conteúdo, o gabarito, a explicação e os vínculos com editais.
          </p>
        </div>
      </header>

      {isValidId ? (
        <AdminQuestionForm mode="edit" questionId={questionId} />
      ) : (
        <div className={styles.errorPanel} role="alert">
          <p>Identificador de questão inválido.</p>
          <Link className={styles.secondaryButton} href="/admin/questoes">Voltar para questões</Link>
        </div>
      )}
    </main>
  );
}
