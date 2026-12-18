"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { FaPen, FaPlus, FaTrash } from "react-icons/fa";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAuth } from "@/contexts/authContext";
import adminService from "@/services/adminService";
import type { Edital } from "@/types/Question";
import { formatTitleCase } from "@/utils/formatLabel";
import { getAdminErrorMessage, getAdminFieldErrors } from "@/utils/adminError";
import styles from "../admin.module.css";

export default function AdminEditaisPage() {
  const { user } = useAuth();
  const canDelete = user?.role === "admin";

  const [editais, setEditais] = useState<Edital[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Edital | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Edital | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const loadEditais = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      setEditais(await adminService.listEditais());
    } catch (loadError) {
      setError(getAdminErrorMessage(loadError, "Não foi possível carregar os editais."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEditais();
  }, [loadEditais]);

  const resetForm = () => {
    setEditing(null);
    setTitle("");
    setDescription("");
    setFormError("");
    setFieldErrors({});
  };

  const openCreateForm = () => {
    resetForm();
    setFeedback("");
    setFormOpen(true);
  };

  const openEditForm = (edital: Edital) => {
    resetForm();
    setFeedback("");
    setEditing(edital);
    setTitle(edital.title);
    setDescription(edital.description ?? "");
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    resetForm();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      setFormError("Informe o título do edital.");
      setFieldErrors({ title: "Informe o título do edital." });
      return;
    }

    setSaving(true);
    setFormError("");
    setFieldErrors({});

    try {
      const payload = { title: trimmedTitle, description: description.trim() };

      if (editing) {
        await adminService.updateEdital(editing.id, payload);
      } else {
        await adminService.createEdital(payload);
      }

      await loadEditais();
      setFeedback(editing ? "Edital atualizado com sucesso." : "Edital criado com sucesso.");
      setFormOpen(false);
      resetForm();
    } catch (saveError) {
      setFormError(getAdminErrorMessage(saveError, "Não foi possível salvar o edital."));
      setFieldErrors(getAdminFieldErrors(saveError));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    const target = deleteTarget;
    if (!target) return;

    setDeleteTarget(null);
    setDeletingId(target.id);
    setDeleteError("");
    setFeedback("");

    try {
      await adminService.deleteEdital(target.id);
      await loadEditais();
      setFeedback("Edital excluído com sucesso.");
    } catch (deleteFailure) {
      setDeleteError(getAdminErrorMessage(deleteFailure, "Não foi possível excluir o edital."));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main id="conteudo" className={styles.adminMain}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>Conteúdo</p>
          <h1 className={styles.pageTitle}>Editais</h1>
          <p className={styles.pageDescription}>
            Crie, edite e organize os editais usados nos filtros dos simulados.
          </p>
        </div>
        <button className={styles.primaryButton} onClick={openCreateForm} type="button">
          <FaPlus size={13} aria-hidden="true" /> Novo edital
        </button>
      </header>

      {feedback && <p className={styles.feedbackSuccess} role="status">{feedback}</p>}
      {deleteError && <p className={styles.feedbackError} role="alert">{deleteError}</p>}

      {formOpen && (
        <section className={styles.panel} aria-labelledby="edital-form-title">
          <h2 id="edital-form-title" className={styles.sectionTitle}>
            {editing ? "Editar edital" : "Novo edital"}
          </h2>
          <form className={styles.formStack} onSubmit={handleSubmit}>
            <div className={styles.field}>
              <label className={styles.fieldLabel} htmlFor="edital-title">Título</label>
              <input
                id="edital-title"
                className={styles.input}
                value={title}
                onChange={event => setTitle(event.target.value)}
                maxLength={255}
                required
                aria-invalid={Boolean(fieldErrors.title)}
                aria-describedby={fieldErrors.title ? "edital-title-error" : undefined}
              />
              {fieldErrors.title && (
                <span id="edital-title-error" className={styles.fieldError}>{fieldErrors.title}</span>
              )}
            </div>

            <div className={styles.field}>
              <label className={styles.fieldLabel} htmlFor="edital-description">Descrição (opcional)</label>
              <textarea
                id="edital-description"
                className={styles.textarea}
                value={description}
                onChange={event => setDescription(event.target.value)}
                rows={3}
                maxLength={2000}
                aria-describedby={fieldErrors.description ? "edital-description-error" : undefined}
              />
              {fieldErrors.description && (
                <span id="edital-description-error" className={styles.fieldError}>{fieldErrors.description}</span>
              )}
            </div>

            {formError && <p className={styles.formError} role="alert">{formError}</p>}

            <div className={styles.formActions}>
              <button className={styles.secondaryButton} onClick={closeForm} type="button" disabled={saving}>
                Cancelar
              </button>
              <button className={styles.primaryButton} type="submit" disabled={saving}>
                {saving ? "Salvando..." : editing ? "Salvar alterações" : "Criar edital"}
              </button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <p className={styles.loadingState} role="status">Carregando editais...</p>
      ) : error ? (
        <div className={styles.errorPanel} role="alert">
          <p>{error}</p>
          <button className={styles.secondaryButton} onClick={() => void loadEditais()} type="button">
            Tentar novamente
          </button>
        </div>
      ) : editais.length === 0 ? (
        <div className={styles.emptyState}>
          <p>Nenhum edital cadastrado ainda.</p>
          <button className={styles.primaryButton} onClick={openCreateForm} type="button">
            <FaPlus size={13} aria-hidden="true" /> Criar primeiro edital
          </button>
        </div>
      ) : (
        <section className={styles.panel} aria-label="Editais cadastrados">
          <ul className={styles.editalList}>
            {editais.map(edital => (
              <li key={edital.id} className={styles.editalItem}>
                <div className={styles.editalInfo}>
                  <h2 className={styles.editalTitle}>{formatTitleCase(edital.title)}</h2>
                  {edital.description && <p className={styles.editalDescription}>{edital.description}</p>}
                  <span className={styles.editalCount}>
                    {edital.questions_count ?? 0} {edital.questions_count === 1 ? "questão vinculada" : "questões vinculadas"}
                  </span>
                </div>
                <div className={styles.itemActions}>
                  <button className={styles.secondaryButton} onClick={() => openEditForm(edital)} type="button">
                    <FaPen size={12} aria-hidden="true" /> Editar
                  </button>
                  {canDelete && (
                    <button
                      className={styles.dangerButton}
                      onClick={() => { setDeleteError(""); setDeleteTarget(edital); }}
                      disabled={deletingId === edital.id}
                      type="button"
                    >
                      <FaTrash size={12} aria-hidden="true" /> Excluir
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir edital?"
        message={deleteTarget
          ? (deleteTarget.questions_count
              ? `Este edital está vinculado a ${deleteTarget.questions_count} questão(ões). As questões não serão excluídas; elas perderão este vínculo. Esta ação não pode ser desfeita.`
              : "Esta ação não pode ser desfeita.")
          : ""}
        confirmLabel="Excluir"
        danger
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeleteTarget(null)}
      />
    </main>
  );
}
