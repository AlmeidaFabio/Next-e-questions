"use client";
import React from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useTheme } from "../hooks/useTheme";
import ThemeToggle from "../components/ThemeToggle";
import styles from "./page.module.css";
import { FaArrowRight } from "react-icons/fa";

export default function HomePage() {
  const router = useRouter();
  const { theme } = useTheme();

  const handleStart = () => {
    router.push("/start");
  };

  return (
    <div className={`${styles.container} ${styles[theme]}`}>
      <div className={styles.themeCorner}>
        <ThemeToggle />
      </div>
      <main id="conteudo" className={styles.backgroundGradient}>
        {/* Título principal */}
        <h1 className={styles.siteTitle}>
          Edital em Questão
        </h1>

        {/* Imagem hero */}
        <div className={styles.heroImageContainer}>
          <Image
            src="/images/hero.webp"
            alt="Edital em Questão - Plataforma de estudos para concursos públicos"
            width={1600}
            height={900}
            className={styles.heroImage}
            priority
          />
        </div>

        {/* Seção do cabeçalho */}
        <div className={styles.header}>
          <p className={styles.subtitle}>
            Sua plataforma de estudos para concursos públicos
          </p>
        </div>

        {/* Seção dos botões */}
        <div className={styles.buttonSection}>
          <button 
            className={styles.startButton} 
            onClick={handleStart}
            aria-label="Iniciar estudos na plataforma"
          >
            <div className={styles.buttonGradient}>
              <div className={styles.buttonContent}>
                <div className={styles.buttonTextContainer}>
                  <span className={styles.startButtonText}>
                    Começar Estudos
                  </span>
                  <span className={styles.startButtonSubtext}>
                    Vamos à aprovação!
                  </span>
                </div>
                <div className={styles.buttonIconContainer}>
                  <span className={styles.buttonIconGradient}>
                    <FaArrowRight 
                      size={22} 
                      className={styles.buttonIcon}
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </div>
            </div>
          </button>
        </div>
      </main>
    </div>
  );
}
