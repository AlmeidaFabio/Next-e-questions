"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/authContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AppShell } from '@/components/AppShell';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StorageService } from '@/services/storageService';
import { formatDuration } from '@/utils/timeUtils';
import { FaBookOpen, FaChartBar, FaCog, FaHistory, FaHourglassHalf, FaSignOutAlt, FaUserShield } from 'react-icons/fa';
import styles from './user.module.css';

export default function UserPage() {
  const router = useRouter();
  const { logout, user } = useAuth();

  const [stats, setStats] = useState({
    totalQuizzes: 0,
    averageScore: 0,
    totalTimeSpent: 0,
  });
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      if (user?.id) {
        const userStats = await StorageService.loadUserStats(user.id);
        setStats({
          totalQuizzes: userStats.totalQuizzes || 0,
          averageScore: userStats.averageScore || 0,
          totalTimeSpent: userStats.totalTimeSpent || 0,
        });
      }
    };
    fetchStats();
  }, [user]);

  const menuItems = [
    ...(user?.role === "admin" || user?.role === "moderator"
      ? [{
          id: "admin",
          title: "Administração",
          subtitle: "Gerencie questões, editais e importações",
          icon: <FaUserShield />,
          color: "#7c3aed",
          onPress: () => router.push("/admin"),
        }]
      : []),
    {
      id: 'history',
      title: 'Histórico',
      subtitle: 'Visualize seus simulados anteriores',
      icon: <FaHistory />,
      color: '#6366f1',
      onPress: () => router.push('/history'),
    },
    {
      id: 'notebook',
      title: 'Caderno de Erros',
      subtitle: 'Revise as questões que você errou',
      icon: <FaBookOpen />,
      color: '#8b5cf6',
      onPress: () => router.push('/notebook'),
    },
    {
      id: 'in-progress',
      title: 'Simulados em Andamento',
      subtitle: 'Continue simulados não finalizados',
      icon: <FaHourglassHalf />,
      color: '#f43f5e',
      onPress: () => router.push('/in-progress'),
    },
    {
      id: 'stats',
      title: 'Estatísticas',
      subtitle: 'Acompanhe seu progresso',
      icon: <FaChartBar />,
      color: '#10b981',
      onPress: () => router.push('/stats'),
    },
    {
      id: 'settings',
      title: 'Configurações',
      subtitle: 'Preferências e gerenciamento',
      icon: <FaCog />,
      color: '#f59e0b',
      onPress: () => router.push('/settings'),
    },
  ];

  const handleLogout = async () => {
    setLogoutDialogOpen(false);
    await logout();
    router.push('/login');
  };

  return (
    <ProtectedRoute>
      <AppShell>
        <div className={styles.backgroundGradient}>
          <main id="conteudo" className={styles.container}>
          <div className={styles.content}>
            {/* Header */}
            <div className={styles.header}>
              <h1 className={styles.title}>Meu Perfil</h1>
              <p className={styles.subtitle}>
                Gerencie seus dados e acompanhe seu progresso
              </p>
            </div>

            {/* Menu Items */}
            <div className={styles.menuContainer}>
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  className={styles.menuItem}
                  onClick={item.onPress}
                  type="button"
                >
                  <div className={styles.menuItemGradient}>
                    <div className={styles.iconContainer} style={{ backgroundColor: item.color }}>
                      <span className={styles.icon} aria-hidden="true">{item.icon}</span>
                    </div>
                    <div className={styles.menuItemContent}>
                      <h3 className={styles.menuItemTitle}>{item.title}</h3>
                      <p className={styles.menuItemSubtitle}>{item.subtitle}</p>
                    </div>
                    <span className={styles.chevron}>›</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Quick Stats */}
            <div className={styles.quickStatsContainer}>
              <h2 className={styles.quickStatsTitle}>Resumo Rápido</h2>
              <div className={styles.quickStatsGrid}>
                <div className={styles.quickStatItem}>
                  <span className={styles.quickStatNumber}>{stats.totalQuizzes}</span>
                  <span className={styles.quickStatLabel}>Simulados</span>
                </div>
                <div className={styles.quickStatItem}>
                  <span className={styles.quickStatNumber}>{stats.averageScore}%</span>
                  <span className={styles.quickStatLabel}>Média</span>
                </div>
                <div className={styles.quickStatItem}>
                  <span className={styles.quickStatNumber}>{formatDuration(stats.totalTimeSpent)}</span>
                  <span className={styles.quickStatLabel}>Tempo</span>
                </div>
              </div>
            </div>

            {/* Logout Button */}
            <button
              className={styles.logoutButton}
              onClick={() => setLogoutDialogOpen(true)}
              type="button"
            >
              <div className={styles.logoutGradient}>
                <span className={styles.logoutIcon} aria-hidden="true"><FaSignOutAlt /></span>
                <span className={styles.logoutText}>Sair da Conta</span>
              </div>
            </button>
          </div>
          </main>
        </div>
        <ConfirmDialog
          open={logoutDialogOpen}
          title="Sair da conta?"
          message="Você precisará entrar novamente neste dispositivo."
          confirmLabel="Sair"
          onConfirm={handleLogout}
          onCancel={() => setLogoutDialogOpen(false)}
        />
      </AppShell>
    </ProtectedRoute>
  );
} 
