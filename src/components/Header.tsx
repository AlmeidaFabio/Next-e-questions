"use client"
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FaHome, FaSignInAlt, FaUser } from 'react-icons/fa';
import { useAuth } from '@/contexts/authContext';
import ThemeToggle from './ThemeToggle';
import styles from './Header.module.css';

export function Header() {
  const { user } = useAuth();
  const pathname = usePathname();
  const profileHref = user ? '/user' : '/login';
  const homeHref = user ? '/start' : '/';

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <div className={styles.content}>
          <Link
            href={homeHref}
            className={styles.logo}
            aria-label={user
              ? "Edital em Questão — ir para a tela de montar simulado"
              : "Edital em Questão — página inicial"}
          >
            <span className={styles.title}>Edital em Questão</span>
          </Link>

          <div className={styles.greeting}>
            {user ? (
              <span className={styles.greetingText}>
                Olá, {user.name}
              </span>
            ) : (
              <span className={styles.greetingText}>
                Bem-vindo
              </span>
            )}
          </div>

          <nav className={styles.nav} aria-label="Navegação principal">
            <Link
              href={homeHref}
              className={`${styles.navButton} ${styles.iconButton}`}
              aria-current={pathname === homeHref ? 'page' : undefined}
              aria-label={user ? "Ir para a tela de montar simulado" : "Ir para a página inicial"}
              title="Início"
            >
              <FaHome size={18} aria-hidden="true" />
            </Link>
            <Link
              href={profileHref}
              className={`${styles.navButton} ${styles.iconButton}`}
              aria-current={pathname === profileHref ? 'page' : undefined}
              aria-label={user ? 'Abrir meu perfil' : 'Entrar na conta'}
              title={user ? 'Perfil' : 'Entrar'}
            >
              {user ? <FaUser size={18} aria-hidden="true" /> : <FaSignInAlt size={18} aria-hidden="true" />}
            </Link>
            {user && <ThemeToggle />}
          </nav>
        </div>
      </div>
    </header>
  );
}
