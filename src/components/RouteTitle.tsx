"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

const ROUTE_TITLES: Record<string, string> = {
  "/": "Edital em Questão — Simulados para concursos",
  "/login": "Entrar — Edital em Questão",
  "/register": "Criar conta — Edital em Questão",
  "/start": "Montar simulado — Edital em Questão",
  "/question": "Simulado — Edital em Questão",
  "/end": "Resultado do simulado — Edital em Questão",
  "/history": "Histórico — Edital em Questão",
  "/in-progress": "Simulados em andamento — Edital em Questão",
  "/notebook": "Caderno de erros — Edital em Questão",
  "/quiz-details": "Detalhes do simulado — Edital em Questão",
  "/stats": "Estatísticas — Edital em Questão",
  "/user": "Meu perfil — Edital em Questão",
  "/settings": "Configurações — Edital em Questão",
  "/privacy-policy": "Política de Privacidade — Edital em Questão",
  "/terms-of-service": "Termos de Uso — Edital em Questão",
};

export default function RouteTitle() {
  const pathname = usePathname();

  useEffect(() => {
    document.title = ROUTE_TITLES[pathname] ?? "Edital em Questão";
  }, [pathname]);

  return null;
}
