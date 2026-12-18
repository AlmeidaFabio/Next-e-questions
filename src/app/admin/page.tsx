"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FaBookOpen, FaClipboardList, FaEdit, FaFileImport, FaPlus, FaTags, FaUsers } from "react-icons/fa";
import { useAuth } from "@/contexts/authContext";
import adminService from "@/services/adminService";
import { getAdminErrorMessage } from "@/utils/adminError";
import styles from "./admin.module.css";

interface AdminSummary {
  questions: number;
  editais: number;
  subjects: number;
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<AdminSummary>({ questions: 0, editais: 0, subjects: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [questions, editais, taxonomy] = await Promise.all([
        adminService.listQuestions({ perPage: 1 }),
        adminService.listEditais(),
        adminService.getTaxonomy(),
      ]);
      setSummary({
        questions: questions.total,
        editais: editais.length,
        subjects: taxonomy.subjects.length,
      });
    } catch (loadError) {
      setError(getAdminErrorMessage(loadError, "Não foi possível carregar o resumo administrativo."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const isAdmin = user?.role === "admin";

  return (
    <main id="conteudo" className={styles.adminMain}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>Administração de conteúdo</p>
          <h1 className={styles.pageTitle}>Visão geral</h1>
          <p className={styles.pageDescription}>
            Gerencie editais, questões e importações do banco de conteúdo.
          </p>
        </div>
      </header>

      {error && (
        <div className={styles.errorPanel} role="alert">
          <p>{error}</p>
          <button className={styles.secondaryButton} onClick={() => void loadSummary()} type="button">
            Tentar novamente
          </button>
        </div>
      )}

      <div className={styles.statsGrid} aria-label="Resumo do conteúdo">
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Questões cadastradas</span>
          <strong className={styles.statValue}>{loading ? "-" : summary.questions}</strong>
          <span className={styles.statHint}>Total disponível no banco</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Editais</span>
          <strong className={styles.statValue}>{loading ? "-" : summary.editais}</strong>
          <span className={styles.statHint}>Editais cadastrados</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statLabel}>Assuntos</span>
          <strong className={styles.statValue}>{loading ? "-" : summary.subjects}</strong>
          <span className={styles.statHint}>Assuntos no catálogo</span>
        </div>
      </div>

      <section className={styles.panel} aria-labelledby="admin-quick-actions-title">
        <h2 id="admin-quick-actions-title" className={styles.sectionTitle}>Ações rápidas</h2>
        <div className={styles.quickActions}>
          <Link href="/admin/questoes/nova" className={styles.actionCard}>
            <span className={styles.actionIcon}><FaPlus size={18} aria-hidden="true" /></span>
            <span>
              <strong className={styles.actionTitle}>Nova questão</strong>
              <span className={styles.actionText}>Cadastre uma questão manualmente, com alternativas e gabarito.</span>
            </span>
          </Link>
          <Link href="/admin/questoes" className={styles.actionCard}>
            <span className={styles.actionIcon}><FaClipboardList size={18} aria-hidden="true" /></span>
            <span>
              <strong className={styles.actionTitle}>Gerenciar questões</strong>
              <span className={styles.actionText}>Pesquise, filtre, edite ou exclua questões existentes.</span>
            </span>
          </Link>
          <Link href="/admin/editais" className={styles.actionCard}>
            <span className={styles.actionIcon}><FaEdit size={18} aria-hidden="true" /></span>
            <span>
              <strong className={styles.actionTitle}>Gerenciar editais</strong>
              <span className={styles.actionText}>Crie e edite editais e consulte as questões vinculadas.</span>
            </span>
          </Link>
          {isAdmin && (
            <>
              <Link href="/admin/assuntos" className={styles.actionCard}>
                <span className={styles.actionIcon}><FaTags size={18} aria-hidden="true" /></span>
                <span>
                  <strong className={styles.actionTitle}>Gerenciar assuntos</strong>
                  <span className={styles.actionText}>Organize assuntos e tópicos e evite variações de grafia.</span>
                </span>
              </Link>
              <Link href="/admin/usuarios" className={styles.actionCard}>
                <span className={styles.actionIcon}><FaUsers size={18} aria-hidden="true" /></span>
                <span>
                  <strong className={styles.actionTitle}>Gerenciar usuários</strong>
                  <span className={styles.actionText}>Consulte usuários e altere papéis de acesso.</span>
                </span>
              </Link>
              <Link href="/admin/importar" className={styles.actionCard}>
                <span className={styles.actionIcon}><FaFileImport size={18} aria-hidden="true" /></span>
                <span>
                  <strong className={styles.actionTitle}>Importar questões</strong>
                  <span className={styles.actionText}>Adicione várias questões de uma vez usando um arquivo JSON.</span>
                </span>
              </Link>
            </>
          )}
        </div>
      </section>

      <p className={styles.pageFootnote}>
        <FaBookOpen size={13} aria-hidden="true" /> As alterações feitas nesta área afetam o banco de questões usado nos simulados.
      </p>
    </main>
  );
}
