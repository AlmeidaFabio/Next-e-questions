"use client";
import { ReactNode, useState } from "react";
import { useRouter } from "next/navigation";
import { FaExclamationTriangle, FaFileAlt, FaLock, FaSignOutAlt, FaTrashAlt } from "react-icons/fa";
import { useAuth } from "@/contexts/authContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppShell } from "@/components/AppShell";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StorageService } from "@/services/storageService";
import styles from "./settings.module.css";

interface SettingItemProps {
  title: string;
  subtitle: string;
  icon: ReactNode;
  danger?: boolean;
  onClick: () => void;
}

function SettingItem({ title, subtitle, icon, danger = false, onClick }: SettingItemProps) {
  return (
    <div className={styles.settingItem}>
      <button
        type="button"
        className={`${styles.settingItemGradient} ${styles.settingButton}`}
        onClick={onClick}
      >
        <div className={styles.settingItemContent}>
          <div className={styles.settingItemLeft}>
            <span className={styles.settingIcon} aria-hidden="true">{icon}</span>
            <div className={styles.settingText}>
              <span className={`${styles.settingTitle} ${danger ? styles.dangerTitle : ""}`}>{title}</span>
              <span className={styles.settingSubtitle}>{subtitle}</span>
            </div>
          </div>
          <span className={styles.chevron} aria-hidden="true">›</span>
        </div>
      </button>
    </div>
  );
}

function LegalItem({ title, subtitle, href, icon }: { title: string; subtitle: string; href: string; icon: ReactNode }) {
  return (
    <a href={href} className={styles.settingItem} style={{ textDecoration: "none" }}>
      <div className={styles.settingItemGradient}>
        <div className={styles.settingItemContent}>
          <div className={styles.settingItemLeft}>
            <span className={styles.settingIcon} aria-hidden="true">{icon}</span>
            <div className={styles.settingText}>
              <span className={styles.settingTitle}>{title}</span>
              <span className={styles.settingSubtitle}>{subtitle}</span>
            </div>
          </div>
          <span className={styles.chevron} aria-hidden="true">›</span>
        </div>
      </div>
    </a>
  );
}

export default function SettingsPage() {
  return (
    <ProtectedRoute>
      <AppShell>
        <SettingsContent />
      </AppShell>
    </ProtectedRoute>
  );
}

function SettingsContent() {
  const router = useRouter();
  const { user, logout, deleteAccount } = useAuth();
  const [pendingAction, setPendingAction] = useState<"clear" | "logout" | "delete" | null>(null);
  const [status, setStatus] = useState<{ message: string; isError: boolean } | null>(null);

  const handleClearData = () => {
    setStatus(null);
    setPendingAction("clear");
  };

  const handleLogout = () => {
    setPendingAction("logout");
  };

  const handleDeleteAccount = () => {
    setStatus(null);
    setPendingAction("delete");
  };

  const handleConfirmAction = async () => {
    const action = pendingAction;
    setPendingAction(null);

    if (action === "clear" && user?.id) {
      try {
        await StorageService.clearAllData(user.id);
        setStatus({ message: "Dados locais removidos.", isError: false });
      } catch {
        setStatus({ message: "Erro ao limpar os dados locais.", isError: true });
      }
      return;
    }

    if (action === "logout") {
      await logout();
      router.push("/login");
      return;
    }

    if (action === "delete" && user?.id) {
      const result = await deleteAccount();

      if (!result.success) {
        setStatus({
          message: result.error || "Não foi possível excluir a conta. Tente novamente.",
          isError: true,
        });
        return;
      }

      await StorageService.clearAllData(user.id);
      router.push("/login");
    }
  };

  const dialogCopy = pendingAction === "delete"
    ? {
        title: "Excluir minha conta?",
        message: "Sua conta, seus simulados e suas estatísticas serão apagados permanentemente. Esta ação não pode ser desfeita.",
        confirmLabel: "Excluir conta",
        danger: true,
      }
    : pendingAction === "clear"
      ? {
          title: "Limpar dados locais?",
          message: "Os dados salvos neste dispositivo serão removidos. O histórico no servidor não será alterado.",
          confirmLabel: "Limpar dados",
          danger: false,
        }
      : {
          title: "Sair da conta?",
          message: "Você precisará entrar novamente neste dispositivo.",
          confirmLabel: "Sair",
          danger: false,
        };

  return (
    <main id="conteudo" className={styles.container}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 32 }}>
        <button className={styles.backButton} onClick={() => router.back()} type="button">
          ← Voltar
        </button>
        <h1 className={styles.title} style={{ margin: 0 }}>
          Configurações
        </h1>
      </div>
      {status && (
        <p
          className={`${styles.statusMessage} ${status.isError ? styles.statusError : ""}`}
          role={status.isError ? "alert" : "status"}
        >
          {status.message}
        </p>
      )}

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Dados</h2>
        <SettingItem
          title="Limpar dados locais"
          subtitle="Remover dados salvos neste dispositivo"
          icon={<FaTrashAlt />}
          onClick={handleClearData}
        />
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Legal</h2>
        <LegalItem
          title="Política de Privacidade"
          subtitle="Como tratamos seus dados"
          href="/privacy-policy"
          icon={<FaLock />}
        />
        <LegalItem
          title="Termos de Serviço"
          subtitle="Regras de uso da plataforma"
          href="/terms-of-service"
          icon={<FaFileAlt />}
        />
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Conta</h2>
        <SettingItem
          title="Sair da conta"
          subtitle="Encerrar a sessão neste dispositivo"
          icon={<FaSignOutAlt />}
          onClick={handleLogout}
        />
        <SettingItem
          title="Excluir minha conta"
          subtitle="Apagar permanentemente a conta e os dados do servidor"
          icon={<FaExclamationTriangle />}
          danger
          onClick={handleDeleteAccount}
        />
      </div>
      <ConfirmDialog
        open={pendingAction !== null}
        title={dialogCopy.title}
        message={dialogCopy.message}
        confirmLabel={dialogCopy.confirmLabel}
        danger={dialogCopy.danger}
        onConfirm={handleConfirmAction}
        onCancel={() => setPendingAction(null)}
      />
    </main>
  );
}
