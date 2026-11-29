import type { NavigationItem } from "@/types/navigation";

export const merchantNavigation = [
  { href: "/negocio/inicio", label: "Inicio", icon: "home" },
  { href: "/negocio/clientes", label: "Clientes", icon: "customers" },
  { href: "/negocio/ventas", label: "Ventas a crédito", icon: "sales" },
  { href: "/negocio/cobros", label: "Cobros", icon: "payments" },
  { href: "/negocio/productos", label: "Productos y servicios", icon: "products" },
  { href: "/negocio/configuracion", label: "Configuración", icon: "settings" },
] as const satisfies readonly NavigationItem[];
