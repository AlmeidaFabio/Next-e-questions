"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FaEdit, FaPlus, FaTrash } from "react-icons/fa";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAuth } from "@/contexts/authContext";
import adminService from "@/services/adminService";
import type { AdminSubject, AdminTopic } from "@/types/Admin";
import { formatTitleCase } from "@/utils/formatLabel";
import { getAdminErrorMessage } from "@/utils/adminError";
import styles from "../admin.module.css";

interface TopicFormState {
  subjectId: number;
  editingTopic: AdminTopic | null;
  name: string;
}

interface DeleteTarget {
  type: "subject" | "topic";
  id: number;
  name: string;
  subjectName: string;
  questionsCount?: number | null;
}

export default function AdminSubjectsPage() {
  const { user } = useAuth();

  if (user?.role !== "admin") {
    return (
      <main id="conteudo" className={styles.adminMain}>
        <header className={styles.pageHeader}>
          <div>
            <p className={styles.eyebrow}>Conteúdo</p>
            <h1 className={styles.pageTitle}>Assuntos e tópicos</h1>
          </div>
        </header>
        <div className={styles.errorPanel} role="alert">
          <p>O gerenciamento de assuntos e tópicos é restrito a administradores.</p>
          <Link className={styles.secondaryButton} href="/admin">Voltar para o painel</Link>
        </div>
      </main>
    );
  }

  return <AdminSubjectsContent />;
}

function AdminSubjectsContent() {
  const [subjects, setSubjects] = useState<AdminSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const [subjectFormOpen, setSubjectFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<AdminSubject | null>(null);
  const [subjectName, setSubjectName] = useState("");
  const [subjectSaving, setSubjectSaving] = useState(false);
  const [subjectError, setSubjectError] = useState("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);

  const [topicForm, setTopicForm] = useState<TopicFormState | null>(null);
  const [topicSaving, setTopicSaving] = useState(false);
  const [topicError, setTopicError] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTaxonomy = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await adminService.getTaxonomy();
      setSubjects(response.subjects);
      setSelectedSubjectId(current => (
        current !== null && response.subjects.some(subject => subject.id === current) ? current : null
      ));
    } catch (loadError) {
      setError(getAdminErrorMessage(loadError, "Não foi possível carregar os assuntos e tópicos."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTaxonomy();
  }, [loadTaxonomy]);

  const resetSubjectForm = () => {
    setEditingSubject(null);
    setSubjectName("");
    setSubjectError("");
  };

  const openCreateSubject = () => {
    resetSubjectForm();
    setFeedback("");
    setDeleteError("");
    setSubjectFormOpen(true);
  };

  const openEditSubject = (subject: AdminSubject) => {
    resetSubjectForm();
    setFeedback("");
    setDeleteError("");
    setEditingSubject(subject);
    setSubjectName(subject.name);
    setSubjectFormOpen(true);
  };

  const closeSubjectForm = () => {
    setSubjectFormOpen(false);
    resetSubjectForm();
  };

  const selectSubject = (subjectId: number) => {
    setSelectedSubjectId(subjectId);
    setTopicForm(null);
    setTopicError("");
    setFeedback("");
    setDeleteError("");
  };

  const handleSubjectSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = subjectName.trim();

    if (!name) {
      setSubjectError("Informe o nome do assunto.");
      return;
    }

    setSubjectSaving(true);
    setSubjectError("");
    setFeedback("");

    try {
      let createdSubjectId: number | null = null;

      if (editingSubject) {
        await adminService.updateSubject(editingSubject.id, name);
      } else {
        const created = await adminService.createSubject(name);
        createdSubjectId = created.id;
      }

      await loadTaxonomy();
      if (createdSubjectId !== null) {
        setSelectedSubjectId(createdSubjectId);
      }
      setSubjectFormOpen(false);
      resetSubjectForm();
      setFeedback(editingSubject ? "Assunto atualizado com sucesso." : "Assunto criado com sucesso.");
    } catch (requestError) {
      setSubjectError(getAdminErrorMessage(requestError, "Não foi possível salvar o assunto."));
    } finally {
      setSubjectSaving(false);
    }
  };

  const openCreateTopic = (subjectId: number) => {
    setTopicError("");
    setFeedback("");
    setTopicForm({ subjectId, editingTopic: null, name: "" });
  };

  const openEditTopic = (subjectId: number, topic: AdminTopic) => {
    setTopicError("");
    setFeedback("");
    setTopicForm({ subjectId, editingTopic: topic, name: topic.name });
  };

  const closeTopicForm = () => {
    setTopicForm(null);
    setTopicError("");
  };

  const handleTopicSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!topicForm) return;
    const name = topicForm.name.trim();

    if (!name) {
      setTopicError("Informe o nome do tópico.");
      return;
    }

    setTopicSaving(true);
    setTopicError("");
    setFeedback("");

    try {
      if (topicForm.editingTopic) {
        await adminService.updateTopic(topicForm.editingTopic.id, name);
      } else {
        await adminService.createTopic(topicForm.subjectId, name);
      }

      await loadTaxonomy();
      setTopicForm(null);
      setFeedback(topicForm.editingTopic ? "Tópico atualizado com sucesso." : "Tópico criado com sucesso.");
    } catch (requestError) {
      setTopicError(getAdminErrorMessage(requestError, "Não foi possível salvar o tópico."));
    } finally {
      setTopicSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    const target = deleteTarget;
    if (!target) return;

    setDeleteTarget(null);
    setDeleting(true);
    setDeleteError("");
    setFeedback("");

    try {
      if (target.type === "subject") {
        await adminService.deleteSubject(target.id);
        setFeedback(`Assunto "${target.name}" excluído com sucesso.`);
        if (target.id === selectedSubjectId) {
          setSelectedSubjectId(null);
          setTopicForm(null);
          setTopicError("");
        }
      } else {
        await adminService.deleteTopic(target.id);
        setFeedback(`Tópico "${target.name}" excluído com sucesso.`);
      }
      await loadTaxonomy();
    } catch (requestError) {
      setDeleteError(getAdminErrorMessage(requestError, "Não foi possível excluir o item."));
    } finally {
      setDeleting(false);
    }
  };

  const selectedSubject = subjects.find(subject => subject.id === selectedSubjectId) ?? null;

  return (
    <main id="conteudo" className={styles.adminMain}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>Conteúdo</p>
          <h1 className={styles.pageTitle}>Assuntos e tópicos</h1>
          <p className={styles.pageDescription}>
            Organize o catálogo de assuntos e tópicos para evitar variações de grafia nas questões.
          </p>
        </div>
        <button className={styles.primaryButton} onClick={openCreateSubject} type="button">
          <FaPlus size={13} aria-hidden="true" /> Novo assunto
        </button>
      </header>

      {feedback && <p className={styles.feedbackSuccess} role="status">{feedback}</p>}
      {deleteError && <p className={styles.feedbackError} role="alert">{deleteError}</p>}

      {subjectFormOpen && (
        <section className={styles.panel} aria-labelledby="subject-form-title">
          <h2 id="subject-form-title" className={styles.sectionTitle}>
            {editingSubject ? "Renomear assunto" : "Novo assunto"}
          </h2>
          <form className={styles.formStack} onSubmit={handleSubjectSubmit}>
            <div className={styles.field}>
              <label className={styles.fieldLabel} htmlFor="subject-name">Nome do assunto</label>
              <input
                id="subject-name"
                className={styles.input}
                value={subjectName}
                onChange={event => setSubjectName(event.target.value)}
                maxLength={255}
                required
                autoFocus
                aria-describedby="subject-name-hint"
              />
              <span id="subject-name-hint" className={styles.fieldHint}>
                O cadastro ignora diferenças de maiúsculas, acentos, espaços extras e traços. Renomear um assunto atualiza as questões vinculadas.
              </span>
            </div>
            {subjectError && <p className={styles.formError} role="alert">{subjectError}</p>}
            <div className={styles.formActions}>
              <button className={styles.secondaryButton} onClick={closeSubjectForm} disabled={subjectSaving} type="button">
                Cancelar
              </button>
              <button className={styles.primaryButton} type="submit" disabled={subjectSaving}>
                {subjectSaving ? "Salvando..." : editingSubject ? "Salvar nome" : "Criar assunto"}
              </button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <p className={styles.loadingState} role="status">Carregando assuntos e tópicos...</p>
      ) : error ? (
        <div className={styles.errorPanel} role="alert">
          <p>{error}</p>
          <button className={styles.secondaryButton} onClick={() => void loadTaxonomy()} type="button">
            Tentar novamente
          </button>
        </div>
      ) : subjects.length === 0 ? (
        <div className={styles.emptyState}>
          <p>Nenhum assunto cadastrado ainda. Crie o primeiro assunto para começar.</p>
          <button className={styles.primaryButton} onClick={openCreateSubject} type="button">
            <FaPlus size={13} aria-hidden="true" /> Criar primeiro assunto
          </button>
        </div>
      ) : (
        <div className={styles.taxonomyLayout}>
          <section className={`${styles.panel} ${styles.subjectListPanel}`} aria-labelledby="subject-list-title">
            <div>
              <h2 id="subject-list-title" className={styles.sectionTitle}>Assuntos</h2>
              <p className={styles.fieldHint}>Selecione um assunto para ver e gerenciar seus tópicos.</p>
            </div>
            <ul className={styles.subjectList}>
              {subjects.map(subject => {
                const isActive = subject.id === selectedSubjectId;

                return (
                  <li key={subject.id}>
                    <button
                      className={`${styles.subjectListItem} ${isActive ? styles.subjectListItemActive : ""}`}
                      onClick={() => selectSubject(subject.id)}
                      aria-pressed={isActive}
                      type="button"
                    >
                      <span className={styles.subjectListName}>{formatTitleCase(subject.name)}</span>
                      <span className={styles.subjectListMeta}>
                        {subject.topics.length} {subject.topics.length === 1 ? "tópico" : "tópicos"}
                        {" · "}{subject.questions_count ?? 0} {(subject.questions_count ?? 0) === 1 ? "questão" : "questões"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {selectedSubject ? (
            <section className={`${styles.panel} ${styles.subjectDetail}`} aria-labelledby="subject-detail-title">
              <div className={styles.taxonomyHeader}>
                <div>
                  <h2 id="subject-detail-title" className={styles.taxonomyTitle}>
                    {formatTitleCase(selectedSubject.name)}
                  </h2>
                  <p className={styles.userMeta}>
                    {selectedSubject.questions_count ?? 0} {(selectedSubject.questions_count ?? 0) === 1 ? "questão vinculada" : "questões vinculadas"}
                    {" · "}{selectedSubject.topics.length} {selectedSubject.topics.length === 1 ? "tópico" : "tópicos"}
                  </p>
                </div>
                <div className={styles.itemActions}>
                  <button className={styles.secondaryButton} onClick={() => openEditSubject(selectedSubject)} type="button">
                    <FaEdit size={12} aria-hidden="true" /> Renomear
                  </button>
                  <button
                    className={styles.dangerButton}
                    onClick={() => {
                      setDeleteError("");
                      setDeleteTarget({
                        type: "subject",
                        id: selectedSubject.id,
                        name: selectedSubject.name,
                        subjectName: selectedSubject.name,
                        questionsCount: selectedSubject.questions_count,
                      });
                    }}
                    disabled={deleting}
                    type="button"
                  >
                    <FaTrash size={12} aria-hidden="true" /> Excluir
                  </button>
                </div>
              </div>

              {selectedSubject.topics.length === 0 ? (
                <p className={styles.fieldHint}>Nenhum tópico cadastrado neste assunto.</p>
              ) : (
                <ul className={styles.topicList}>
                  {selectedSubject.topics.map(topic => (
                    <li key={topic.id} className={styles.topicItem}>
                      <span>{formatTitleCase(topic.name)}</span>
                      <div className={styles.topicActions}>
                        <button
                          className={styles.topicButton}
                          onClick={() => openEditTopic(selectedSubject.id, topic)}
                          type="button"
                        >
                          <FaEdit size={11} aria-hidden="true" /> Editar
                        </button>
                        <button
                          className={`${styles.topicButton} ${styles.topicDangerButton}`}
                          onClick={() => {
                            setDeleteError("");
                            setDeleteTarget({
                              type: "topic",
                              id: topic.id,
                              name: topic.name,
                              subjectName: selectedSubject.name,
                            });
                          }}
                          disabled={deleting}
                          type="button"
                        >
                          <FaTrash size={11} aria-hidden="true" /> Excluir
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {topicForm && topicForm.subjectId === selectedSubject.id ? (
                <form className={styles.topicForm} onSubmit={handleTopicSubmit}>
                  <div className={styles.field}>
                    <label className={styles.fieldLabel} htmlFor={`topic-name-${selectedSubject.id}`}>
                      {topicForm.editingTopic ? "Renomear tópico" : "Novo tópico"}
                    </label>
                    <input
                      id={`topic-name-${selectedSubject.id}`}
                      className={styles.input}
                      value={topicForm.name}
                      onChange={event => setTopicForm(current => current ? { ...current, name: event.target.value } : current)}
                      maxLength={255}
                      required
                      autoFocus
                    />
                  </div>
                  {topicError && <p className={styles.formError} role="alert">{topicError}</p>}
                  <div className={styles.formActions}>
                    <button className={styles.secondaryButton} onClick={closeTopicForm} disabled={topicSaving} type="button">
                      Cancelar
                    </button>
                    <button className={styles.primaryButton} type="submit" disabled={topicSaving}>
                      {topicSaving ? "Salvando..." : topicForm.editingTopic ? "Salvar tópico" : "Adicionar tópico"}
                    </button>
                  </div>
                </form>
              ) : (
                <div>
                  <button className={styles.secondaryButton} onClick={() => openCreateTopic(selectedSubject.id)} type="button">
                    <FaPlus size={12} aria-hidden="true" /> Adicionar tópico
                  </button>
                </div>
              )}
            </section>
          ) : (
            <section className={`${styles.panel} ${styles.subjectDetailEmpty}`} aria-live="polite">
              <p>Selecione um assunto na lista para ver os tópicos.</p>
            </section>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.type === "subject" ? "Excluir assunto?" : "Excluir tópico?"}
        message={deleteTarget
          ? deleteTarget.type === "subject"
            ? (deleteTarget.questionsCount
                ? `O assunto "${deleteTarget.name}" possui ${deleteTarget.questionsCount} questão(ões) vinculadas. Ele só pode ser excluído quando não houver questões usando-o.`
                : `O assunto "${deleteTarget.name}" e todos os seus tópicos serão removidos. Esta ação não pode ser desfeita.`)
            : `O tópico "${deleteTarget.name}" do assunto "${deleteTarget.subjectName}" só pode ser excluído quando não houver questões usando-o.`
          : ""}
        confirmLabel="Excluir"
        danger
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeleteTarget(null)}
      />
    </main>
  );
}
