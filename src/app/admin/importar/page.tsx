"use client";

import { ChangeEvent, useEffect, useState } from "react";
import Link from "next/link";
import {
  FaCheckCircle,
  FaDownload,
  FaExclamationTriangle,
  FaFileCode,
  FaUpload,
} from "react-icons/fa";
import { useAuth } from "@/contexts/authContext";
import adminService from "@/services/adminService";
import ApiError from "@/utils/ApiError";
import type {
  AdminImportPayload,
  AdminImportResult,
} from "@/types/Admin";
import { getAdminErrorMessage } from "@/utils/adminError";
import styles from "../admin.module.css";

const EXAMPLE_PAYLOAD: AdminImportPayload = {
  version: 1,
  editais: [
    {
      title: "Exemplo - Edital 2026",
      description: "Descrição opcional do edital.",
    },
  ],
  questions: [
    {
      question: "Qual é o prazo para interposição de recurso?",
      subject: "Direito Administrativo",
      topic: "Recursos administrativos",
      explanation: "O prazo é de dez dias, conforme a legislação de exemplo.",
      options: [
        { text: "Cinco dias", is_correct: false },
        { text: "Dez dias", is_correct: true },
        { text: "Quinze dias", is_correct: false },
        { text: "Vinte dias", is_correct: false },
      ],
      editais: ["Exemplo - Edital 2026"],
    },
  ],
};

function isImportResult(value: unknown): value is AdminImportResult {
  return Boolean(
    value
    && typeof value === "object"
    && "summary" in value
    && "errors" in value
    && Array.isArray((value as AdminImportResult).errors)
  );
}

function formatErrorLocation(error: AdminImportResult["errors"][number]): string {
  if (typeof error.index !== "number") return "";
  if (error.field?.startsWith("editais.")) return `Edital ${error.index + 1}: `;
  return `Questão ${error.index + 1}: `;
}

function ImportResultPanel({
  result,
  imported,
}: {
  result: AdminImportResult;
  imported: boolean;
}) {
  const { summary } = result;
  const editaisToCreate = result.editais_to_create ?? [];
  const subjectsToCreate = result.subjects_to_create ?? [];

  return (
    <section
      className={styles.panel}
      aria-labelledby="import-result-title"
      role={result.valid ? "status" : "alert"}
    >
      <div className={styles.resultHeader}>
        <div>
          <h2 id="import-result-title" className={styles.sectionTitle}>
            {result.valid
              ? imported ? "Importação concluída" : "Pré-visualização da importação"
              : "Foram encontrados erros"}
          </h2>
          <p className={styles.resultMessage}>{result.message}</p>
        </div>
        {result.valid
          ? <FaCheckCircle className={styles.successIcon} size={24} aria-hidden="true" />
          : <FaExclamationTriangle className={styles.errorIcon} size={24} aria-hidden="true" />}
      </div>

      <div className={styles.summaryGrid}>
        <div className={styles.summaryCard}>
          <span>Questões no arquivo</span>
          <strong>{summary.questions_in_file}</strong>
        </div>
        <div className={styles.summaryCard}>
          <span>Questões a importar</span>
          <strong>{summary.questions_to_import}</strong>
        </div>
        <div className={styles.summaryCard}>
          <span>Já existentes (ignoradas)</span>
          <strong>{summary.questions_skipped}</strong>
        </div>
        <div className={styles.summaryCard}>
          <span>Editais a criar</span>
          <strong>{summary.editais_to_create}</strong>
        </div>
        {typeof summary.questions_imported === "number" && (
          <div className={styles.summaryCard}>
            <span>Questões importadas</span>
            <strong>{summary.questions_imported}</strong>
          </div>
        )}
        {typeof summary.editais_created === "number" && (
          <div className={styles.summaryCard}>
            <span>Editais criados</span>
            <strong>{summary.editais_created}</strong>
          </div>
        )}
        {typeof summary.subjects_to_create === "number" && (
          <div className={styles.summaryCard}>
            <span>{imported ? "Assuntos criados" : "Assuntos a criar"}</span>
            <strong>{imported ? summary.subjects_created ?? summary.subjects_to_create : summary.subjects_to_create}</strong>
          </div>
        )}
        {typeof summary.topics_to_create === "number" && (
          <div className={styles.summaryCard}>
            <span>{imported ? "Tópicos criados" : "Tópicos a criar"}</span>
            <strong>{imported ? summary.topics_created ?? summary.topics_to_create : summary.topics_to_create}</strong>
          </div>
        )}
      </div>

      {editaisToCreate.length > 0 && (
        <div className={styles.resultBlock}>
          <h3 className={styles.resultBlockTitle}>{imported ? "Editais criados" : "Editais que serão criados"}</h3>
          <div className={styles.chipList}>
            {editaisToCreate.map(edital => (
              <span key={edital.title} className={styles.chip}>{edital.title}</span>
            ))}
          </div>
        </div>
      )}

      {subjectsToCreate.length > 0 && (
        <div className={styles.resultBlock}>
          <h3 className={styles.resultBlockTitle}>
            {imported ? "Assuntos e tópicos criados" : "Assuntos e tópicos que serão criados"}
          </h3>
          <ul className={styles.skippedList}>
            {subjectsToCreate.map(subject => (
              <li key={subject.name}>
                <strong>{subject.name}</strong>
                <span>Tópicos: {subject.topics.length > 0 ? subject.topics.join(", ") : "nenhum"}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.errors.length > 0 && (
        <div className={styles.resultBlock}>
          <h3 className={styles.resultBlockTitle}>Erros encontrados</h3>
          <ul className={styles.errorList}>
            {result.errors.map((error, index) => (
              <li key={`${error.field ?? "error"}-${index}`}>
                {formatErrorLocation(error)}{error.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.skipped.length > 0 && (
        <div className={styles.resultBlock}>
          <h3 className={styles.resultBlockTitle}>Questões já existentes (ignoradas)</h3>
          <ul className={styles.skippedList}>
            {result.skipped.map(item => (
              <li key={item.index}>
                <strong>Questão {item.index + 1}:</strong> {item.question}
                <span>{item.reason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default function AdminImportPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [jsonText, setJsonText] = useState("");
  const [fileError, setFileError] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<AdminImportResult | null>(null);
  const [imported, setImported] = useState<AdminImportResult | null>(null);
  const [validating, setValidating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [templatePayload, setTemplatePayload] = useState<AdminImportPayload>(EXAMPLE_PAYLOAD);

  useEffect(() => {
    if (!isAdmin) return;

    let active = true;

    adminService.getTaxonomy()
      .then(taxonomy => {
        if (!active) return;

        const subject = taxonomy.subjects.find(item => item.topics.length > 0);
        const topic = subject?.topics[0];

        if (!subject || !topic) return;

        setTemplatePayload(current => ({
          ...current,
          questions: current.questions.map(question => ({
            ...question,
            subject: subject.name,
            topic: topic.name,
          })),
        }));
      })
      .catch(() => {
        // O modelo padrão continua disponível se o catálogo não puder ser carregado.
      });

    return () => { active = false; };
  }, [isAdmin]);

  const templateJson = JSON.stringify(templatePayload, null, 2);

  const updateJsonText = (text: string) => {
    setJsonText(text);
    setPreview(null);
    setImported(null);
    setError("");
    setFileError("");
  };

  const parsePayload = (): AdminImportPayload | null => {
    try {
      const parsed: unknown = JSON.parse(jsonText);

      if (!parsed || typeof parsed !== "object" || !Array.isArray((parsed as AdminImportPayload).questions)) {
        setError("O JSON precisa ser um objeto com o campo \"questions\" contendo uma lista de questões.");
        return null;
      }

      return parsed as AdminImportPayload;
    } catch {
      setError("O conteúdo informado não é um JSON válido. Verifique chaves, vírgulas e aspas.");
      return null;
    }
  };

  const handleResultError = (requestError: unknown): boolean => {
    if (requestError instanceof ApiError && requestError.status === 422 && isImportResult(requestError.details)) {
      setPreview(requestError.details);
      setError("");
      return true;
    }

    return false;
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setFileError("O arquivo é muito grande. Envie um JSON de até 2 MB.");
      return;
    }

    try {
      updateJsonText(await file.text());
    } catch {
      setFileError("Não foi possível ler o arquivo selecionado.");
    }
  };

  const handlePreview = async () => {
    setError("");
    setPreview(null);
    setImported(null);

    const payload = parsePayload();
    if (!payload) return;

    setValidating(true);
    try {
      setPreview(await adminService.previewImport(payload));
    } catch (requestError) {
      if (!handleResultError(requestError)) {
        setError(getAdminErrorMessage(requestError, "Não foi possível validar o arquivo."));
      }
    } finally {
      setValidating(false);
    }
  };

  const handleImport = async () => {
    setError("");
    const payload = parsePayload();
    if (!payload) return;

    setImporting(true);
    try {
      const result = await adminService.importQuestions(payload);
      setImported(result);
      setPreview(null);
    } catch (requestError) {
      if (!handleResultError(requestError)) {
        setError(getAdminErrorMessage(requestError, "Não foi possível importar as questões."));
      }
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob([templateJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "modelo-importacao-questoes.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const resetImport = () => {
    setJsonText("");
    setPreview(null);
    setImported(null);
    setError("");
    setFileError("");
  };

  const displayedResult = imported ?? preview;

  return (
    <main id="conteudo" className={styles.adminMain}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>Conteúdo</p>
          <h1 className={styles.pageTitle}>Importar questões</h1>
          <p className={styles.pageDescription}>
            Adicione questões em lote a partir de um arquivo JSON, com pré-visualização antes de gravar.
          </p>
        </div>
        {isAdmin && (
          <button className={styles.secondaryButton} onClick={downloadTemplate} type="button">
            <FaDownload size={13} aria-hidden="true" /> Baixar modelo
          </button>
        )}
      </header>

      {!isAdmin ? (
        <div className={styles.errorPanel} role="alert">
          <p>A importação em lote é permitida somente para administradores.</p>
          <Link className={styles.secondaryButton} href="/admin/questoes">Voltar para questões</Link>
        </div>
      ) : (
        <>
          <section className={styles.panel} aria-labelledby="import-file-title">
            <div className={styles.resultHeader}>
              <div>
                <h2 id="import-file-title" className={styles.sectionTitle}>Arquivo JSON</h2>
                <p className={styles.instruction}>
                  Envie um arquivo .json ou cole o conteúdo. O limite é de 50 questões por importação.
                  Editais novos precisam ser declarados na seção <code>editais</code> do arquivo.
                  Assuntos e tópicos que ainda não existirem serão criados automaticamente a partir das questões.
                </p>
              </div>
              <FaFileCode className={styles.sectionIcon} size={22} aria-hidden="true" />
            </div>

            <div className={styles.importInputRow}>
              <label className={styles.fileButton}>
                <FaUpload size={13} aria-hidden="true" /> Selecionar arquivo
                <input
                  className={styles.fileInput}
                  type="file"
                  accept=".json,application/json"
                  onChange={event => void handleFileChange(event)}
                />
              </label>
              <span className={styles.fieldHint}>Formato aceito: .json, até 2 MB</span>
            </div>

            {fileError && <p className={styles.fieldError} role="alert">{fileError}</p>}

            <div className={styles.field}>
              <label className={styles.fieldLabel} htmlFor="import-json">Ou cole o JSON aqui</label>
              <textarea
                id="import-json"
                className={`${styles.textarea} ${styles.jsonTextarea}`}
                value={jsonText}
                onChange={event => updateJsonText(event.target.value)}
                placeholder={templateJson}
                spellCheck={false}
              />
            </div>

            {error && <p className={styles.formError} role="alert">{error}</p>}

            <div className={styles.formActions}>
              {imported && (
                <button className={styles.secondaryButton} onClick={resetImport} type="button">
                  Nova importação
                </button>
              )}
              <button
                className={styles.primaryButton}
                onClick={() => void handlePreview()}
                disabled={!jsonText.trim() || validating || importing}
                type="button"
              >
                {validating ? "Validando..." : "Validar arquivo"}
              </button>
            </div>
          </section>

          {displayedResult && (
            <ImportResultPanel result={displayedResult} imported={Boolean(imported)} />
          )}

          {preview?.valid && !imported && (
            <div className={styles.importConfirm}>
              <p>Nenhuma alteração foi gravada ainda. Confirme para importar as questões listadas acima.</p>
              <button
                className={styles.primaryButton}
                onClick={() => void handleImport()}
                disabled={importing}
                type="button"
              >
                {importing ? "Importando..." : "Confirmar importação"}
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
