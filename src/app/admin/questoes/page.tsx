"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FaPen, FaPlus, FaSearch, FaTrash } from "react-icons/fa";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAuth } from "@/contexts/authContext";
import adminService from "@/services/adminService";
import type { AdminQuestion, AdminQuestionListResponse } from "@/types/Admin";
import type { Edital } from "@/types/Question";
import { formatTitleCase } from "@/utils/formatLabel";
import { getAdminErrorMessage } from "@/utils/adminError";
import styles from "../admin.module.css";

interface AppliedFilters {
  search: string;
  subject: string;
  editalId: string;
  page: number;
}

const EMPTY_FILTERS: AppliedFilters = { search: "", subject: "", editalId: "", page: 1 };

function truncate(value: string, length = 100): string {
  return value.length > length ? `${value.slice(0, length)}...` : value;
}

export default function AdminQuestionsPage() {
  const { user } = useAuth();
  const canDelete = user?.role === "admin";

  const [editais, setEditais] = useState<Edital[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [metaError, setMetaError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [subjectInput, setSubjectInput] = useState("");
  const [editalInput, setEditalInput] = useState("");
  const [applied, setApplied] = useState<AppliedFilters>(EMPTY_FILTERS);

  const [pageData, setPageData] = useState<AdminQuestionListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AdminQuestion | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    const loadMeta = async () => {
      try {
        const [loadedEditais, loadedTaxonomy] = await Promise.all([
          adminService.listEditais(),
          adminService.getTaxonomy(),
        ]);

        if (!active) return;
        setEditais(loadedEditais);
        setSubjects(loadedTaxonomy.subjects.map(subject => subject.name));
      } catch (loadError) {
        if (active) {
          setMetaError(getAdminErrorMessage(loadError, "Não foi possível carregar os filtros."));
        }
      }
    };

    void loadMeta();
    return () => { active = false; };
  }, []);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const loaded = await adminService.listQuestions({
        search: applied.search,
        subject: applied.subject || undefined,
        editalId: applied.editalId ? Number(applied.editalId) : undefined,
        page: applied.page,
        perPage: 20,
      });
      setPageData(loaded);
    } catch (loadError) {
      setError(getAdminErrorMessage(loadError, "Não foi possível carregar as questões."));
    } finally {
      setLoading(false);
    }
  }, [applied]);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  const handleFilterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback("");
    setApplied({
      search: searchInput,
      subject: subjectInput,
      editalId: editalInput,
      page: 1,
    });
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setSubjectInput("");
    setEditalInput("");
    setFeedback("");
    setApplied(EMPTY_FILTERS);
  };

  const goToPage = (page: number) => {
    setFeedback("");
    setApplied(current => ({ ...current, page }));
  };

  const handleDeleteConfirm = async () => {
    const target = deleteTarget;
    if (!target) return;

    setDeleteTarget(null);
    setDeletingId(target.id);
    setDeleteError("");
    setFeedback("");

    try {
      await adminService.deleteQuestion(target.id);
      setFeedback("Questão excluída com sucesso.");

      if (pageData && pageData.data.length === 1 && applied.page > 1) {
        setApplied(current => ({ ...current, page: current.page - 1 }));
      } else {
        await loadQuestions();
      }
    } catch (deleteFailure) {
      setDeleteError(getAdminErrorMessage(deleteFailure, "Não foi possível excluir a questão."));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main id="conteudo" className={styles.adminMain}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>Conteúdo</p>
          <h1 className={styles.pageTitle}>Questões</h1>
          <p className={styles.pageDescription}>
            Pesquise, edite, crie e remova questões do banco de conteúdo.
          </p>
        </div>
        <Link className={styles.primaryButton} href="/admin/questoes/nova">
          <FaPlus size={13} aria-hidden="true" /> Nova questão
        </Link>
      </header>

      {feedback && <p className={styles.feedbackSuccess} role="status">{feedback}</p>}
      {deleteError && <p className={styles.feedbackError} role="alert">{deleteError}</p>}

      <section className={styles.panel} aria-labelledby="question-filters-title">
        <h2 id="question-filters-title" className={styles.sectionTitle}>Filtrar questões</h2>
        {metaError && <p className={styles.fieldError} role="alert">{metaError}</p>}
        <form className={styles.filtersForm} onSubmit={handleFilterSubmit}>
          <div className={styles.filterSearch}>
            <label className={styles.fieldLabel} htmlFor="question-search">Buscar</label>
            <input
              id="question-search"
              className={styles.input}
              value={searchInput}
              onChange={event => setSearchInput(event.target.value)}
              placeholder="Enunciado, tópico ou assunto"
            />
          </div>
          <div className={styles.filterField}>
            <label className={styles.fieldLabel} htmlFor="question-subject">Assunto</label>
            <select
              id="question-subject"
              className={styles.select}
              value={subjectInput}
              onChange={event => setSubjectInput(event.target.value)}
            >
              <option value="">Todos os assuntos</option>
              {subjects.map(subject => (
                <option key={subject} value={subject}>{formatTitleCase(subject)}</option>
              ))}
            </select>
          </div>
          <div className={styles.filterField}>
            <label className={styles.fieldLabel} htmlFor="question-edital">Edital</label>
            <select
              id="question-edital"
              className={styles.select}
              value={editalInput}
              onChange={event => setEditalInput(event.target.value)}
            >
              <option value="">Todos os editais</option>
              {editais.map(edital => (
                <option key={edital.id} value={edital.id}>{formatTitleCase(edital.title)}</option>
              ))}
            </select>
          </div>
          <div className={styles.filterActions}>
            <button className={styles.primaryButton} type="submit">
              <FaSearch size={12} aria-hidden="true" /> Filtrar
            </button>
            <button className={styles.secondaryButton} type="button" onClick={handleClearFilters}>
              Limpar
            </button>
          </div>
        </form>
      </section>

      {loading ? (
        <p className={styles.loadingState} role="status">Carregando questões...</p>
      ) : error ? (
        <div className={styles.errorPanel} role="alert">
          <p>{error}</p>
          <button className={styles.secondaryButton} onClick={() => void loadQuestions()} type="button">
            Tentar novamente
          </button>
        </div>
      ) : !pageData || pageData.data.length === 0 ? (
        <div className={styles.emptyState}>
          <p>Nenhuma questão encontrada com os filtros atuais.</p>
          <Link className={styles.primaryButton} href="/admin/questoes/nova">
            <FaPlus size={13} aria-hidden="true" /> Cadastrar questão
          </Link>
        </div>
      ) : (
        <>
          <p className={styles.resultCount} role="status">
            {pageData.total} {pageData.total === 1 ? "questão encontrada" : "questões encontradas"}
          </p>
          <ul className={styles.questionList}>
            {pageData.data.map(question => (
              <li key={question.id} className={styles.questionCard}>
                <div className={styles.questionCardTop}>
                  <div className={styles.questionTags}>
                    <span className={styles.tag}>{formatTitleCase(question.subject)}</span>
                    <span className={styles.questionMeta}>{question.topic}</span>
                  </div>
                  <div className={styles.itemActions}>
                    <Link className={styles.secondaryButton} href={`/admin/questoes/${question.id}`}>
                      <FaPen size={12} aria-hidden="true" /> Editar
                    </Link>
                    {canDelete && (
                      <button
                        className={styles.dangerButton}
                        onClick={() => { setDeleteError(""); setDeleteTarget(question); }}
                        disabled={deletingId === question.id}
                        type="button"
                      >
                        <FaTrash size={12} aria-hidden="true" /> Excluir
                      </button>
                    )}
                  </div>
                </div>
                <h2 className={styles.questionTitle}>{question.question}</h2>
                <p className={styles.questionEditais}>
                  Editais: {question.editais.length
                    ? question.editais.map(edital => formatTitleCase(edital.title)).join(", ")
                    : "Sem edital vinculado"}
                </p>
              </li>
            ))}
          </ul>
          <nav className={styles.pagination} aria-label="Paginação de questões">
            <button
              className={styles.secondaryButton}
              onClick={() => goToPage(pageData.current_page - 1)}
              disabled={pageData.current_page <= 1}
              type="button"
            >
              Anterior
            </button>
            <span className={styles.pageInfo}>
              Página {pageData.current_page} de {Math.max(pageData.last_page, 1)}
            </span>
            <button
              className={styles.secondaryButton}
              onClick={() => goToPage(pageData.current_page + 1)}
              disabled={pageData.current_page >= pageData.last_page}
              type="button"
            >
              Próxima
            </button>
          </nav>
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir questão?"
        message={deleteTarget
          ? `A questão "${truncate(deleteTarget.question)}" será removida do banco. Esta ação não pode ser desfeita.`
          : ""}
        confirmLabel="Excluir"
        danger
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeleteTarget(null)}
      />
    </main>
  );
}
