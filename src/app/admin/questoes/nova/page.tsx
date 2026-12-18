import Link from "next/link";
import AdminQuestionForm from "@/components/admin/AdminQuestionForm";
import styles from "../../admin.module.css";

export default function AdminNewQuestionPage() {
  return (
    <main id="conteudo" className={styles.adminMain}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>
            <Link href="/admin/questoes" className={styles.breadcrumbLink}>Questões</Link>
            {" / "}nova questão
          </p>
          <h1 className={styles.pageTitle}>Nova questão</h1>
          <p className={styles.pageDescription}>
            Preencha o enunciado, as alternativas, a explicação e os editais vinculados.
          </p>
        </div>
      </header>
      <AdminQuestionForm mode="create" />
    </main>
  );
}
