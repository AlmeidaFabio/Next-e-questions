"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FaSearch, FaTrash, FaUserShield } from "react-icons/fa";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useAuth } from "@/contexts/authContext";
import adminService from "@/services/adminService";
import type { AdminUser, AdminUserListResponse, AdminUserRole } from "@/types/Admin";
import { getAdminErrorMessage } from "@/utils/adminError";
import styles from "../admin.module.css";

const ROLE_LABELS: Record<AdminUserRole, string> = {
  user: "Usuário",
  moderator: "Moderador",
  admin: "Administrador",
};

const ROLE_OPTIONS: AdminUserRole[] = ["user", "moderator", "admin"];

interface AppliedFilters {
  search: string;
  role: AdminUserRole | "";
  page: number;
}

const EMPTY_FILTERS: AppliedFilters = { search: "", role: "", page: 1 };

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("pt-BR");
}

export default function AdminUsersPage() {
  const { user } = useAuth();

  if (user?.role !== "admin") {
    return (
      <main id="conteudo" className={styles.adminMain}>
        <header className={styles.pageHeader}>
          <div>
            <p className={styles.eyebrow}>Acessos</p>
            <h1 className={styles.pageTitle}>Usuários</h1>
          </div>
        </header>
        <div className={styles.errorPanel} role="alert">
          <p>O gerenciamento de usuários e papéis é restrito a administradores.</p>
          <Link className={styles.secondaryButton} href="/admin">Voltar para o painel</Link>
        </div>
      </main>
    );
  }

  return <AdminUsersContent />;
}

function AdminUsersContent() {
  const { user: currentUser } = useAuth();
  const [searchInput, setSearchInput] = useState("");
  const [roleInput, setRoleInput] = useState<AdminUserRole | "">("");
  const [applied, setApplied] = useState<AppliedFilters>(EMPTY_FILTERS);
  const [pageData, setPageData] = useState<AdminUserListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [mutationError, setMutationError] = useState("");
  const [roleDrafts, setRoleDrafts] = useState<Record<number, AdminUserRole>>({});
  const [roleTarget, setRoleTarget] = useState<{ user: AdminUser; role: AdminUserRole } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const loaded = await adminService.listUsers({
        search: applied.search,
        role: applied.role,
        page: applied.page,
        perPage: 20,
      });
      setPageData(loaded);
      setRoleDrafts({});
    } catch (loadError) {
      setError(getAdminErrorMessage(loadError, "Não foi possível carregar os usuários."));
    } finally {
      setLoading(false);
    }
  }, [applied]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleFilterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback("");
    setMutationError("");
    setApplied({ search: searchInput, role: roleInput, page: 1 });
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setRoleInput("");
    setFeedback("");
    setMutationError("");
    setApplied(EMPTY_FILTERS);
  };

  const goToPage = (page: number) => {
    setFeedback("");
    setMutationError("");
    setApplied(current => ({ ...current, page }));
  };

  const isSelf = (user: AdminUser) => String(currentUser?.id) === String(user.id);

  const handleRoleConfirm = async () => {
    const target = roleTarget;
    if (!target) return;

    setRoleTarget(null);
    setProcessingId(target.user.id);
    setFeedback("");
    setMutationError("");

    try {
      await adminService.updateUserRole(target.user.id, target.role);
      setFeedback(`Papel de ${target.user.name} atualizado para ${ROLE_LABELS[target.role]}.`);
      await loadUsers();
    } catch (requestError) {
      setMutationError(getAdminErrorMessage(requestError, "Não foi possível alterar o papel do usuário."));
    } finally {
      setProcessingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    const target = deleteTarget;
    if (!target) return;

    setDeleteTarget(null);
    setProcessingId(target.id);
    setFeedback("");
    setMutationError("");

    try {
      await adminService.deleteUser(target.id);
      setFeedback(`Usuário ${target.name} excluído com sucesso.`);

      if (pageData && pageData.data.length === 1 && applied.page > 1) {
        setApplied(current => ({ ...current, page: current.page - 1 }));
      } else {
        await loadUsers();
      }
    } catch (requestError) {
      setMutationError(getAdminErrorMessage(requestError, "Não foi possível excluir o usuário."));
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <main id="conteudo" className={styles.adminMain}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>Acessos</p>
          <h1 className={styles.pageTitle}>Usuários</h1>
          <p className={styles.pageDescription}>
            Consulte usuários cadastrados e defina quem pode acessar e administrar o conteúdo.
          </p>
        </div>
      </header>

      {feedback && <p className={styles.feedbackSuccess} role="status">{feedback}</p>}
      {mutationError && <p className={styles.feedbackError} role="alert">{mutationError}</p>}

      <section className={styles.panel} aria-labelledby="user-filters-title">
        <h2 id="user-filters-title" className={styles.sectionTitle}>Filtrar usuários</h2>
        <form className={styles.filtersForm} onSubmit={handleFilterSubmit}>
          <div className={styles.filterSearch}>
            <label className={styles.fieldLabel} htmlFor="user-search">Buscar</label>
            <input
              id="user-search"
              className={styles.input}
              value={searchInput}
              onChange={event => setSearchInput(event.target.value)}
              placeholder="Nome ou e-mail"
            />
          </div>
          <div className={styles.filterField}>
            <label className={styles.fieldLabel} htmlFor="user-role-filter">Papel</label>
            <select
              id="user-role-filter"
              className={styles.select}
              value={roleInput}
              onChange={event => setRoleInput(event.target.value as AdminUserRole | "")}
            >
              <option value="">Todos os papéis</option>
              {ROLE_OPTIONS.map(role => <option key={role} value={role}>{ROLE_LABELS[role]}</option>)}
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
        <p className={styles.loadingState} role="status">Carregando usuários...</p>
      ) : error ? (
        <div className={styles.errorPanel} role="alert">
          <p>{error}</p>
          <button className={styles.secondaryButton} onClick={() => void loadUsers()} type="button">
            Tentar novamente
          </button>
        </div>
      ) : !pageData || pageData.data.length === 0 ? (
        <div className={styles.emptyState}>
          <p>Nenhum usuário encontrado com os filtros atuais.</p>
        </div>
      ) : (
        <>
          <p className={styles.resultCount} role="status">
            {pageData.total} {pageData.total === 1 ? "usuário encontrado" : "usuários encontrados"}
          </p>
          <ul className={styles.userList}>
            {pageData.data.map(item => {
              const self = isSelf(item);
              const draftRole = roleDrafts[item.id] ?? item.role;
              const busy = processingId === item.id;

              return (
                <li key={item.id} className={`${styles.questionCard} ${styles.userCardLayout}`}>
                  <div className={styles.userIdentity}>
                    <div className={styles.userNameRow}>
                      <h2 className={styles.userName}>{item.name}</h2>
                      <span className={styles.tag}>
                        <FaUserShield size={11} aria-hidden="true" /> {ROLE_LABELS[item.role]}
                      </span>
                      {self && <span className={styles.selfBadge}>Você</span>}
                    </div>
                    <p className={styles.userEmail}>{item.email}</p>
                    <span className={styles.userMeta}>Cadastro em {formatDate(item.created_at)}</span>
                  </div>

                  {!self && (
                    <div className={styles.userRoleActions}>
                      <div className={styles.field}>
                        <label className={styles.fieldLabel} htmlFor={`user-role-${item.id}`}>Papel</label>
                        <select
                          id={`user-role-${item.id}`}
                          className={styles.select}
                          value={draftRole}
                          onChange={event => setRoleDrafts(current => ({
                            ...current,
                            [item.id]: event.target.value as AdminUserRole,
                          }))}
                          disabled={busy}
                        >
                          {ROLE_OPTIONS.map(role => (
                            <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                          ))}
                        </select>
                      </div>
                      <button
                        className={styles.secondaryButton}
                        onClick={() => setRoleTarget({ user: item, role: draftRole })}
                        disabled={busy || draftRole === item.role}
                        type="button"
                      >
                        Alterar papel
                      </button>
                      <button
                        className={styles.dangerButton}
                        onClick={() => setDeleteTarget(item)}
                        disabled={busy}
                        type="button"
                      >
                        <FaTrash size={12} aria-hidden="true" /> Excluir
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <nav className={styles.pagination} aria-label="Paginação de usuários">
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
        open={Boolean(roleTarget)}
        title="Alterar papel do usuário?"
        message={roleTarget
          ? `Alterar ${roleTarget.user.name} (${roleTarget.user.email}) de ${ROLE_LABELS[roleTarget.user.role]} para ${ROLE_LABELS[roleTarget.role]}?`
          : ""}
        confirmLabel="Alterar papel"
        danger={Boolean(roleTarget && roleTarget.user.role === "admin" && roleTarget.role !== "admin")}
        onConfirm={() => void handleRoleConfirm()}
        onCancel={() => setRoleTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir usuário?"
        message={deleteTarget
          ? `A conta de ${deleteTarget.name} (${deleteTarget.email}) e seus dados serão removidos. Esta ação não pode ser desfeita.`
          : ""}
        confirmLabel="Excluir"
        danger
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeleteTarget(null)}
      />
    </main>
  );
}
