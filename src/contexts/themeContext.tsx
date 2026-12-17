"use client";
import React, { createContext, useState, useEffect } from 'react';

// Contexto do tema
export const ThemeContext = createContext<{ theme: string; toggleTheme: () => void } | undefined>(undefined);

// Provider do tema
export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setTheme] = useState('light');
  const [mounted, setMounted] = useState(false);

  // Define o tema inicial: preferência salva ou preferência do sistema operacional
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    let savedTheme: string | null = null;
    try {
      savedTheme = localStorage.getItem('theme');
    } catch {
      savedTheme = null;
    }

    const systemTheme = media.matches ? 'dark' : 'light';
    const initialTheme = savedTheme === 'light' || savedTheme === 'dark'
      ? savedTheme
      : systemTheme;

    setTheme(initialTheme);
    document.documentElement.setAttribute('data-theme', initialTheme);
    setMounted(true);

    // Enquanto o usuário não escolher um tema, acompanha o tema do sistema
    const handleSystemThemeChange = (event: MediaQueryListEvent) => {
      let hasSavedPreference = false;
      try {
        hasSavedPreference = localStorage.getItem('theme') !== null;
      } catch {
        hasSavedPreference = false;
      }

      if (!hasSavedPreference) {
        setTheme(event.matches ? 'dark' : 'light');
      }
    };

    media.addEventListener('change', handleSystemThemeChange);
    return () => media.removeEventListener('change', handleSystemThemeChange);
  }, []);

  // Aplica o tema no documento sempre que mudar
  useEffect(() => {
    if (mounted) {
      document.documentElement.setAttribute('data-theme', theme);
    }
  }, [theme, mounted]);

  const toggleTheme = () => {
    setTheme(prev => {
      const nextTheme = prev === 'light' ? 'dark' : 'light';
      try {
        localStorage.setItem('theme', nextTheme);
      } catch {
        // Se o armazenamento não estiver disponível, mantém a troca apenas na sessão
      }
      return nextTheme;
    });
  };

  // Evita flash de conteúdo incorreto durante a hidratação
  if (!mounted) {
    return null;
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
