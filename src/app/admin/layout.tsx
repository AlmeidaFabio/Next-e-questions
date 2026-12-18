"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminRoute } from "@/components/AdminRoute";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/contexts/authContext";
import styles from "./admin.module.css";

const NAV_ITEMS = [
  { href: "/admin", label: "Visão geral", exact: true },
  { href: "/admin/editais", label: "Editais" },
  { href: "/admin/questoes", label: "Questões" },
  { href: "/admin/assuntos", label: "Assuntos", adminOnly: true },
  { href: "/admin/usuarios", label: "Usuários", adminOnly: true },
  { href: "/admin/importar", label: "Importar", adminOnly: true },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();

  return (
    <AdminRoute>
      <AppShell>
        <div className={styles.adminBackground}>
          <div className={styles.adminShell}>
            <nav className={styles.adminNav} aria-label="Navegação da área administrativa">
              <span className={styles.adminBrand}>Administração</span>
              <div className={styles.adminTabs}>
                {NAV_ITEMS.filter(item => !item.adminOnly || user?.role === "admin").map(item => {
                  const isActive = item.exact
                    ? pathname === item.href
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`${styles.adminTab} ${isActive ? styles.adminTabActive : ""}`}
                      aria-current={isActive ? "page" : undefined}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </nav>
            {children}
          </div>
        </div>
      </AppShell>
    </AdminRoute>
  );
}
