"use client";

import { useAuth } from "@/modules/auth/presentation/auth-provider";

export function AdminAccount() {
  const { session } = useAuth();
  return <><div className="admin-breadcrumb">ADMINISTRACIÓN GLOBAL <span>• Mi cuenta</span></div><h1 className="admin-page-title">Mi cuenta</h1><p className="admin-page-description">Información de tu perfil de administración.</p><section className="admin-account-panel"><h2>Datos de la cuenta</h2><dl><div><dt>Nombre</dt><dd>{session?.user.firstName} {session?.user.lastName}</dd></div><div><dt>Correo electrónico</dt><dd>{session?.user.email}</dd></div><div><dt>Perfil</dt><dd>Administrador global</dd></div></dl></section></>;
}
