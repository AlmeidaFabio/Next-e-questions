"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FaPen, FaPlus, FaSearch, FaTrash } from "react-icons/fa";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { BulkQuestionEditDialog } from "@/components/admin/BulkQuestionEditDialog";
import { useAuth } from "@/contexts/authContext";
import adminService from "@/services/adminService";
import type { AdminBulkEditalAction, AdminQuestion, AdminQuestionListResponse } from "@/types/Admin";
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
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());
  const [selectAllFiltered, setSelectAllFiltered] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkError, setBulkError] = useState("");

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

  const clearSelection = () => {
    setSelectedIds(new Set());
    setSelectAllFiltered(false);
  };

  const handleFilterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback("");
    clearSelection();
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
    clearSelection();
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
      clearSelection();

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

  const toggleQuestionSelection = (questionId: number) => {
    if (selectAllFiltered) return;

    setSelectedIds(current => {
      const next = new Set(current);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  };

  const pageQuestionIds = pageData?.data.map(question => question.id) ?? [];
  const allPageSelected = pageQuestionIds.length > 0
    && pageQuestionIds.every(id => selectAllFiltered || selectedIds.has(id));
  const selectedCount = selectAllFiltered ? (pageData?.total ?? 0) : selectedIds.size;

  const togglePageSelection = () => {
    if (selectAllFiltered) return;

    setSelectedIds(current => {
      const next = new Set(current);
      if (allPageSelected) pageQuestionIds.forEach(id => next.delete(id));
      else pageQuestionIds.forEach(id => next.add(id));
      return next;
    });
  };

  const selectAllQuestions = () => {
    setSelectedIds(new Set());
    setSelectAllFiltered(true);
  };

  const handleBulkSubmit = async (action: AdminBulkEditalAction, editalIds: number[]) => {
    if (selectedCount === 0) return;

    setBulkSaving(true);
    setBulkError("");

    try {
      const response = await adminService.bulkUpdateQuestions({
        ...(selectAllFiltered
          ? {
              all_filtered: true,
              filters: {
                search: applied.search || undefined,
                subject: applied.subject || undefined,
                edital_id: applied.editalId ? Number(applied.editalId) : undefined,
              },
            }
          : { question_ids: Array.from(selectedIds) }),
        edital_action: action,
        edital_ids: editalIds,
      });

      setBulkOpen(false);
      clearSelection();
      setFeedback(response.message);
      setApplied(current => ({ ...current, page: 1 }));
    } catch (bulkFailure) {
      setBulkError(getAdminErrorMessage(bulkFailure, "Não foi possível editar as questões selecionadas."));
    } finally {
      setBulkSaving(false);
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
          <div className={styles.resultsToolbar}>
            <p className={styles.resultCount} role="status">
              {pageData.total} {pageData.total === 1 ? "questão encontrada" : "questões encontradas"}
            </p>
            <div className={styles.selectionControls}>
              {!selectAllFiltered && (
                <button className={styles.selectionButton} onClick={togglePageSelection} type="button">
                  {allPageSelected ? "Desmarcar página" : "Selecionar página"}
                </button>
              )}
              {!selectAllFiltered && (
                <button className={styles.selectionButton} onClick={selectAllQuestions} type="button">
                  Selecionar todas as {pageData.total} questões
                </button>
              )}
              {selectAllFiltered && (
                <span className={styles.selectionNotice}>
                  Todas as {pageData.total} questões filtradas estão selecionadas
                </span>
              )}
              {selectedCount > 0 && (
                <button className={styles.selectionButton} onClick={clearSelection} type="button">
                  Limpar seleção
                </button>
              )}
            </div>
          </div>

          {selectedCount > 0 && (
            <div className={styles.bulkBar}>
              <span>
                <strong>{selectedCount}</strong> {selectedCount === 1 ? "questão selecionada" : "questões selecionadas"}
              </span>
              <button
                className={styles.primaryButton}
                onClick={() => { setBulkError(""); setBulkOpen(true); }}
                type="button"
              >
                <FaPen size={12} aria-hidden="true" /> Editar editais em lote
              </button>
            </div>
          )}

          <ul className={styles.questionList}>
            {pageData.data.map(question => (
              <li key={question.id} className={styles.questionCard}>
                <div className={styles.questionCardTop}>
                  <div className={styles.questionSelectGroup}>
                    <input
                      className={styles.questionSelect}
                      type="checkbox"
                      aria-label={`Selecionar questão ${question.id}`}
                      checked={selectAllFiltered || selectedIds.has(question.id)}
                      disabled={selectAllFiltered}
                      onChange={() => toggleQuestionSelection(question.id)}
                    />
                    <div className={styles.questionTags}>
                      <span className={styles.tag}>{formatTitleCase(question.subject)}</span>
                      <span className={styles.questionMeta}>{question.topic}</span>
                    </div>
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

      <BulkQuestionEditDialog
        open={bulkOpen}
        count={selectedCount}
        editais={editais}
        busy={bulkSaving}
        error={bulkError}
        onCancel={() => { if (!bulkSaving) setBulkOpen(false); }}
        onClearError={() => setBulkError("")}
        onSubmit={(action, editalIds) => void handleBulkSubmit(action, editalIds)}
      />
    </main>
  );
}
