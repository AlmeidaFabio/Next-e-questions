"use client";

import { ReactNode, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/authContext";
import { AuthLoading } from "@/components/AuthLoading";
import { ProtectedRoute } from "@/components/ProtectedRoute";

interface AdminRouteProps {
  children: ReactNode;
}

function AdminRoleGate({ children }: AdminRouteProps) {
  const { user } = useAuth();
  const router = useRouter();
  const isAllowed = user?.role === "admin" || user?.role === "moderator";

  useEffect(() => {
    if (user && !isAllowed) {
      router.replace("/start");
    }
  }, [isAllowed, router, user]);

  if (!isAllowed) {
    return <AuthLoading message="Verificando permissões..." />;
  }

  return <>{children}</>;
}

export function AdminRoute({ children }: AdminRouteProps) {
  return (
    <ProtectedRoute>
      <AdminRoleGate>{children}</AdminRoleGate>
    </ProtectedRoute>
  );
}
