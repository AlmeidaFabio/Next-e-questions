"use client";

import { FormEvent, useEffect, useId, useRef, useState } from "react";
import type { AdminBulkEditalAction } from "@/types/Admin";
import type { Edital } from "@/types/Question";
import { formatTitleCase } from "@/utils/formatLabel";
import styles from "./BulkQuestionEditDialog.module.css";

interface BulkQuestionEditDialogProps {
  open: boolean;
  count: number;
  editais: Edital[];
  busy: boolean;
  error: string;
  onCancel: () => void;
  onClearError: () => void;
  onSubmit: (action: AdminBulkEditalAction, editalIds: number[]) => void;
}

const ACTIONS: Array<{
  value: AdminBulkEditalAction;
  label: string;
  help: string;
}> = [
  {
    value: "add",
    label: "Adicionar aos editais atuais",
    help: "Os editais marcados serão adicionados sem remover os que já estão vinculados.",
  },
  {
    value: "replace",
    label: "Substituir os editais atuais",
    help: "Os vínculos atuais serão substituídos pelos editais marcados.",
  },
  {
    value: "remove",
    label: "Remover os editais selecionados",
    help: "Os editais marcados serão desvinculados. Nenhuma questão pode ficar sem edital.",
  },
];

export function BulkQuestionEditDialog({
  open,
  count,
  editais,
  busy,
  error,
  onCancel,
  onClearError,
  onSubmit,
}: BulkQuestionEditDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [action, setAction] = useState<AdminBulkEditalAction>("add");
  const [selectedEditalIds, setSelectedEditalIds] = useState<number[]>([]);

  useEffect(() => {
    if (open) {
      setAction("add");
      setSelectedEditalIds([]);
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (event: Event) => {
      event.preventDefault();
      if (!busy) onCancel();
    };

    dialog.addEventListener("cancel", handleCancel);
    return () => dialog.removeEventListener("cancel", handleCancel);
  }, [busy, onCancel]);

  const toggleEdital = (editalId: number) => {
    onClearError();
    setSelectedEditalIds(current => (
      current.includes(editalId)
        ? current.filter(id => id !== editalId)
        : [...current, editalId]
    ));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || selectedEditalIds.length === 0) return;
    onSubmit(action, selectedEditalIds);
  };

  const submitLabel = action === "add"
    ? "Adicionar editais"
    : action === "replace"
      ? "Substituir editais"
      : "Remover editais";

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onClick={event => {
        if (event.target === dialogRef.current && !busy) onCancel();
      }}
    >
      <form className={styles.content} onSubmit={handleSubmit}>
        <div>
          <h2 id={titleId} className={styles.title}>Editar questões em lote</h2>
          <p id={descriptionId} className={styles.description}>
            {count === 1 ? "1 questão selecionada." : `${count} questões selecionadas.`} Escolha como alterar os editais.
          </p>
        </div>

        <fieldset className={styles.group} disabled={busy}>
          <legend className={styles.legend}>Ação nos editais</legend>
          <div className={styles.actionOptions}>
            {ACTIONS.map(option => (
              <label key={option.value} className={styles.actionOption}>
                <input
                  type="radio"
                  name="bulk-edital-action"
                  value={option.value}
                  checked={action === option.value}
                  onChange={() => {
                    setAction(option.value);
                    onClearError();
                  }}
                />
                <span>
                  <strong>{option.label}</strong>
                  <small>{option.help}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.group} disabled={busy}>
          <legend className={styles.legend}>Editais</legend>
          {editais.length === 0 ? (
            <p className={styles.emptyText}>Nenhum edital cadastrado.</p>
          ) : (
            <div className={styles.editalOptions}>
              {editais.map(edital => (
                <label key={edital.id} className={styles.editalOption}>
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
        </fieldset>

        {error && <p className={styles.error} role="alert">{error}</p>}

        <div className={styles.actions}>
          <button
            className={styles.cancelButton}
            type="button"
            onClick={onCancel}
            disabled={busy}
            autoFocus
          >
            Cancelar
          </button>
          <button
            className={styles.confirmButton}
            type="submit"
            disabled={busy || selectedEditalIds.length === 0 || editais.length === 0}
          >
            {busy ? "Aplicando..." : submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
