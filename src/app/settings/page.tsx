"use client";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/authContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { StorageService } from "@/services/storageService";
import styles from "./settings.module.css";

interface SettingItemProps {
  title: string;
  subtitle: string;
  icon: string;
  danger?: boolean;
  onClick: () => void;
}

function SettingItem({ title, subtitle, icon, danger = false, onClick }: SettingItemProps) {
  return (
    <div className={styles.settingItem}>
      <div className={styles.settingItemGradient}>
        <div className={styles.settingItemContent}>
          <div className={styles.settingItemLeft}>
            <span className={styles.settingIcon}>{icon}</span>
            <div className={styles.settingText}>
              <span className={`${styles.settingTitle} ${danger ? styles.dangerTitle : ""}`}>{title}</span>
              <span className={styles.settingSubtitle}>{subtitle}</span>
            </div>
          </div>
          <button className={styles.chevronButton} onClick={onClick} type="button">
            <span className={styles.chevron}>›</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function LegalItem({ title, subtitle, href, icon }: { title: string; subtitle: string; href: string; icon: string }) {
  return (
    <a href={href} className={styles.settingItem} style={{ textDecoration: "none" }}>
      <div className={styles.settingItemGradient}>
        <div className={styles.settingItemContent}>
          <div className={styles.settingItemLeft}>
            <span className={styles.settingIcon}>{icon}</span>
            <div className={styles.settingText}>
              <span className={styles.settingTitle}>{title}</span>
              <span className={styles.settingSubtitle}>{subtitle}</span>
            </div>
          </div>
          <span className={styles.chevron}>›</span>
        </div>
      </div>
    </a>
  );
}

export default function SettingsPage() {
  return (
    <ProtectedRoute>
      <SettingsContent />
    </ProtectedRoute>
  );
}

function SettingsContent() {
  const router = useRouter();
  const { user, logout, deleteAccount } = useAuth();

  const handleClearData = async () => {
    if (!user?.id) return;

    if (!window.confirm("Tem certeza que deseja limpar os dados salvos neste dispositivo? O histórico no servidor não será alterado.")) {
      return;
    }

    try {
      await StorageService.clearAllData(user.id);
      alert("Dados locais removidos.");
    } catch {
      alert("Erro ao limpar os dados locais.");
    }
  };

  const handleLogout = async () => {
    if (window.confirm("Tem certeza que deseja sair?")) {
      await logout();
      router.push("/login");
    }
  };

  const handleDeleteAccount = async () => {
    if (!user?.id) return;

    const confirmed = window.confirm(
      "Tem certeza que deseja excluir sua conta? Seus simulados e estatísticas serão apagados permanentemente."
    );

    if (!confirmed) return;

    const result = await deleteAccount();

    if (!result.success) {
      alert(result.error || "Não foi possível excluir a conta. Tente novamente.");
      return;
    }

    await StorageService.clearAllData(user.id);
    alert("Conta excluída com sucesso.");
    router.push("/login");
  };

  return (
    <div className={styles.container}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 32 }}>
        <button className={styles.backButton} onClick={() => router.back()} type="button">
          ← Voltar
        </button>
        <h1 className={styles.title} style={{ margin: 0 }}>
          Configurações
        </h1>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Dados</h2>
        <SettingItem
          title="Limpar dados locais"
          subtitle="Remover dados salvos neste dispositivo"
          icon="🗑️"
          onClick={handleClearData}
        />
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Legal</h2>
        <LegalItem
          title="Política de Privacidade"
          subtitle="Como tratamos seus dados"
          href="/privacy-policy"
          icon="🔒"
        />
        <LegalItem
          title="Termos de Serviço"
          subtitle="Regras de uso da plataforma"
          href="/terms-of-service"
          icon="📄"
        />
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Conta</h2>
        <SettingItem
          title="Sair da conta"
          subtitle="Encerrar a sessão neste dispositivo"
          icon="🚪"
          onClick={handleLogout}
        />
        <SettingItem
          title="Excluir minha conta"
          subtitle="Apagar permanentemente a conta e os dados do servidor"
          icon="⚠️"
          danger
          onClick={handleDeleteAccount}
        />
      </div>
    </div>
  );
}
