"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FaPlus, FaRegTrashAlt, FaSave } from "react-icons/fa";
import adminService from "@/services/adminService";
import type { AdminQuestionPayload } from "@/types/Admin";
import type { Edital } from "@/types/Question";
import { formatTitleCase } from "@/utils/formatLabel";
import { getAdminErrorMessage, getAdminFieldErrors } from "@/utils/adminError";
import styles from "@/app/admin/admin.module.css";

interface AdminQuestionFormProps {
  mode: "create" | "edit";
  questionId?: number;
}

interface FormOption {
  key: string;
  id?: number;
  text: string;
}

let optionSequence = 0;

function createOptionKey(): string {
  optionSequence += 1;
  return `admin-option-${optionSequence}`;
}

function optionLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

export default function AdminQuestionForm({ mode, questionId }: AdminQuestionFormProps) {
  const router = useRouter();

  const [editais, setEditais] = useState<Edital[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [questionText, setQuestionText] = useState("");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [explanation, setExplanation] = useState("");
  const [options, setOptions] = useState<FormOption[]>([]);
  const [correctKey, setCorrectKey] = useState("");
  const [selectedEditalIds, setSelectedEditalIds] = useState<number[]>([]);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const loadForm = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    try {
      const [loadedEditais, loadedSubjects, loadedQuestion] = await Promise.all([
        adminService.listEditais(),
        adminService.listSubjects(),
        mode === "edit" && questionId ? adminService.getQuestion(questionId) : Promise.resolve(null),
      ]);

      setEditais(loadedEditais);
      setSubjects(loadedSubjects);

      if (loadedQuestion) {
        setQuestionText(loadedQuestion.question);
        setSubject(loadedQuestion.subject);
        setTopic(loadedQuestion.topic);
        setExplanation(loadedQuestion.explanation);
        setSelectedEditalIds(loadedQuestion.editais.map(edital => edital.id));

        const loadedOptions: FormOption[] = loadedQuestion.options.map(option => ({
          key: createOptionKey(),
          id: option.id,
          text: option.text,
        }));

        while (loadedOptions.length < 2) {
          loadedOptions.push({ key: createOptionKey(), text: "" });
        }

        setOptions(loadedOptions);
        setCorrectKey(
          loadedOptions.find((option, index) => loadedQuestion.options[index]?.is_correct)?.key
            ?? loadedOptions[0]?.key
            ?? ""
        );
      } else {
        const first = { key: createOptionKey(), text: "" };
        const second = { key: createOptionKey(), text: "" };
        setQuestionText("");
        setSubject("");
        setTopic("");
        setExplanation("");
        setOptions([first, second]);
        setCorrectKey(first.key);
        setSelectedEditalIds([]);
      }

      setFormError("");
      setFieldErrors({});
    } catch (error) {
      setLoadError(getAdminErrorMessage(error, "Não foi possível carregar o formulário da questão."));
    } finally {
      setLoading(false);
    }
  }, [mode, questionId]);

  useEffect(() => {
    void loadForm();
  }, [loadForm]);

  const addOption = () => {
    if (options.length >= 10) {
      setFormError("Uma questão pode ter no máximo 10 alternativas.");
      return;
    }

    setFormError("");
    setOptions(current => [...current, { key: createOptionKey(), text: "" }]);
  };

  const removeOption = (key: string) => {
    if (options.length <= 2) {
      setFormError("A questão precisa ter pelo menos duas alternativas.");
      return;
    }

    const nextOptions = options.filter(option => option.key !== key);
    setOptions(nextOptions);

    if (correctKey === key) {
      setCorrectKey(nextOptions[0]?.key ?? "");
    }

    setFormError("");
  };

  const updateOptionText = (key: string, text: string) => {
    setOptions(current => current.map(option => (option.key === key ? { ...option, text } : option)));
  };

  const toggleEdital = (id: number) => {
    setSelectedEditalIds(current => (
      current.includes(id) ? current.filter(item => item !== id) : [...current, id]
    ));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation: Record<string, string> = {};
    const trimmedQuestion = questionText.trim();
    const trimmedSubject = subject.trim();
    const trimmedTopic = topic.trim();
    const trimmedExplanation = explanation.trim();

    if (!trimmedQuestion) validation.question = "Informe o enunciado da questão.";
    if (!trimmedSubject) validation.subject = "Informe o assunto.";
    if (!trimmedTopic) validation.topic = "Informe o tópico.";
    if (!trimmedExplanation) validation.explanation = "Informe a explicação da resposta.";
    if (!correctKey) validation.options = "Selecione a alternativa correta.";
    if (selectedEditalIds.length === 0) validation.edital_ids = "Selecione pelo menos um edital.";

    options.forEach((option, index) => {
      if (!option.text.trim()) {
        validation[`options.${index}.text`] = "Preencha o texto desta alternativa.";
      }
    });

    if (Object.keys(validation).length > 0) {
      setFieldErrors(validation);
      setFormError("Revise os campos destacados antes de salvar.");
      return;
    }

    const payload: AdminQuestionPayload = {
      question: trimmedQuestion,
      subject: trimmedSubject,
      topic: trimmedTopic,
      explanation: trimmedExplanation,
      options: options.map(option => ({
        ...(option.id ? { id: option.id } : {}),
        text: option.text.trim(),
        is_correct: option.key === correctKey,
      })),
      edital_ids: selectedEditalIds,
    };

    setSaving(true);
    setFormError("");
    setFieldErrors({});

    try {
      if (mode === "edit" && questionId) {
        await adminService.updateQuestion(questionId, payload);
      } else {
        await adminService.createQuestion(payload);
      }

      router.push("/admin/questoes");
    } catch (error) {
      setFormError(getAdminErrorMessage(error, "Não foi possível salvar a questão."));
      setFieldErrors(getAdminFieldErrors(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className={styles.loadingState} role="status">Carregando formulário...</p>;
  }

  if (loadError) {
    return (
      <div className={styles.errorPanel} role="alert">
        <p>{loadError}</p>
        <button className={styles.secondaryButton} onClick={() => void loadForm()} type="button">
          Tentar novamente
        </button>
      </div>
    );
  }

  const optionError = Object.entries(fieldErrors).find(([field]) => field === "options" || field.startsWith("options."))?.[1];

  return (
    <>
      {mode === "edit" && (
        <div className={styles.warningBox} role="note">
          <strong>Atenção:</strong> alterar o enunciado, as alternativas ou o gabarito desta questão pode afetar
          simulados que estejam em andamento. Os simulados já finalizados não são alterados.
        </div>
      )}

      {editais.length === 0 && (
        <div className={styles.warningBox} role="alert">
          É necessário cadastrar pelo menos um edital antes de criar ou salvar questões.
          {" "}<Link href="/admin/editais">Ir para editais</Link>
        </div>
      )}

      <form className={`${styles.panel} ${styles.questionForm}`} onSubmit={handleSubmit} noValidate>
        <section className={styles.formSection} aria-labelledby="question-basic-title">
          <h2 id="question-basic-title" className={styles.sectionTitle}>Enunciado e classificação</h2>

          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="admin-question-text">Enunciado</label>
            <textarea
              id="admin-question-text"
              className={styles.textarea}
              value={questionText}
              onChange={event => setQuestionText(event.target.value)}
              rows={5}
              aria-invalid={Boolean(fieldErrors.question)}
              aria-describedby={fieldErrors.question ? "admin-question-error" : undefined}
            />
            {fieldErrors.question && (
              <span id="admin-question-error" className={styles.fieldError}>{fieldErrors.question}</span>
            )}
          </div>

          <div className={styles.twoColumns}>
            <div className={styles.field}>
              <label className={styles.fieldLabel} htmlFor="admin-question-subject">Assunto</label>
              <input
                id="admin-question-subject"
                className={styles.input}
                list="admin-subject-options"
                value={subject}
                onChange={event => setSubject(event.target.value)}
                placeholder="Ex.: Direito Administrativo"
                aria-invalid={Boolean(fieldErrors.subject)}
              />
              <datalist id="admin-subject-options">
                {subjects.map(item => <option key={item} value={item} />)}
              </datalist>
              <span className={styles.fieldHint}>Prefira usar um assunto já existente na lista.</span>
              {fieldErrors.subject && <span className={styles.fieldError}>{fieldErrors.subject}</span>}
            </div>
            <div className={styles.field}>
              <label className={styles.fieldLabel} htmlFor="admin-question-topic">Tópico</label>
              <input
                id="admin-question-topic"
                className={styles.input}
                value={topic}
                onChange={event => setTopic(event.target.value)}
                placeholder="Ex.: Atos administrativos"
                aria-invalid={Boolean(fieldErrors.topic)}
              />
              {fieldErrors.topic && <span className={styles.fieldError}>{fieldErrors.topic}</span>}
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.fieldLabel} htmlFor="admin-question-explanation">Explicação da resposta</label>
            <textarea
              id="admin-question-explanation"
              className={styles.textarea}
              value={explanation}
              onChange={event => setExplanation(event.target.value)}
              rows={4}
              aria-invalid={Boolean(fieldErrors.explanation)}
              aria-describedby={fieldErrors.explanation ? "admin-explanation-error" : undefined}
            />
            {fieldErrors.explanation && (
              <span id="admin-explanation-error" className={styles.fieldError}>{fieldErrors.explanation}</span>
            )}
          </div>
        </section>

        <fieldset className={styles.formSection}>
          <legend className={styles.sectionTitle}>Alternativas</legend>
          <p className={styles.fieldHint}>Marque o botão ao lado esquerdo para indicar a única alternativa correta.</p>

          <div className={styles.optionsEditor}>
            {options.map((option, index) => {
              const letter = optionLetter(index);
              const optionTextError = fieldErrors[`options.${index}.text`];

              return (
                <div className={styles.optionRow} key={option.key}>
                  <label className={styles.correctChoice} title={`Marcar alternativa ${letter} como correta`}>
                    <input
                      type="radio"
                      name="admin-correct-option"
                      checked={correctKey === option.key}
                      onChange={() => setCorrectKey(option.key)}
                      aria-label={`Alternativa ${letter} correta`}
                    />
                    <span className={styles.optionLetter}>{letter}</span>
                  </label>
                  <input
                    className={styles.input}
                    value={option.text}
                    onChange={event => updateOptionText(option.key, event.target.value)}
                    placeholder={`Texto da alternativa ${letter}`}
                    aria-label={`Texto da alternativa ${letter}`}
                    aria-invalid={Boolean(optionTextError)}
                  />
                  <button
                    className={styles.iconDangerButton}
                    onClick={() => removeOption(option.key)}
                    disabled={options.length <= 2}
                    aria-label={`Remover alternativa ${letter}`}
                    title="Remover alternativa"
                    type="button"
                  >
                    <FaRegTrashAlt size={13} aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>

          {optionError && <p className={styles.fieldError} role="alert">{optionError}</p>}

          <button
            className={styles.secondaryButton}
            onClick={addOption}
            disabled={options.length >= 10}
            type="button"
          >
            <FaPlus size={12} aria-hidden="true" /> Adicionar alternativa
          </button>
        </fieldset>

        <fieldset className={styles.formSection}>
          <legend className={styles.sectionTitle}>Editais vinculados</legend>
          {editais.length === 0 ? (
            <p className={styles.fieldHint}>Cadastre um edital para poder vincular a questão.</p>
          ) : (
            <div className={styles.editalCheckGrid}>
              {editais.map(edital => (
                <label key={edital.id} className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={selectedEditalIds.includes(edital.id)}
                    onChange={() => toggleEdital(edital.id)}
                  />
                  <span>{formatTitleCase(edital.title)}</span>
                </label>
              ))}
            </div>
          )}
          {fieldErrors.edital_ids && <p className={styles.fieldError} role="alert">{fieldErrors.edital_ids}</p>}
        </fieldset>

        {formError && <p className={styles.formError} role="alert">{formError}</p>}

        <div className={styles.formActions}>
          <Link className={styles.secondaryButton} href="/admin/questoes">Cancelar</Link>
          <button className={styles.primaryButton} type="submit" disabled={saving || editais.length === 0}>
            <FaSave size={13} aria-hidden="true" />
            {saving ? "Salvando..." : mode === "edit" ? "Salvar alterações" : "Criar questão"}
          </button>
        </div>
      </form>
    </>
  );
}
