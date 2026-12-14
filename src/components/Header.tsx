"use client"
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/authContext';
import ThemeToggle from './ThemeToggle';
import styles from './Header.module.css';

export function Header() {
  const { user } = useAuth();
  const pathname = usePathname();
  const profileHref = user ? '/user' : '/login';

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <div className={styles.content}>
          <Link href="/" className={styles.logo} aria-label="Edital em Questão — página inicial">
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
              href="/"
              className={styles.navButton}
              aria-current={pathname === '/' ? 'page' : undefined}
            >
              Home
            </Link>
            <Link
              href={profileHref}
              className={styles.navButton}
              aria-current={pathname === profileHref ? 'page' : undefined}
            >
              {user ? 'Perfil' : 'Login'}
            </Link>
            <ThemeToggle />
          </nav>
        </div>
      </div>
    </header>
  );
}
