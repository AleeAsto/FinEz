import Link from "next/link";
import { Menu } from "lucide-react";
import { FigmaIcon } from "@/components/ui/figma-icon";
import { useAuth } from "@/modules/auth/presentation/auth-provider";

export function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { session } = useAuth();
  const userName = session ? `${session.user.firstName} ${session.user.lastName}` : "";
  return (
    <header className="sticky top-0 z-20 flex h-(--header-height) shrink-0 items-center justify-between gap-4 bg-surface/90 px-4 shadow-header backdrop-blur-xl sm:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" aria-label="Abrir menú" aria-haspopup="dialog" onClick={onOpenMenu} className="rounded-lg p-2 text-muted hover:bg-soft lg:hidden"><Menu size={20} aria-hidden="true" /></button>
        <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
          <span className="hidden sm:block"><FigmaIcon name="store" /></span>
          <span className="truncate">{session?.store?.commercialName}</span>
          <span aria-hidden="true" className="hidden text-border md:block">/</span>
          <span className="hidden font-semibold text-foreground md:block">Gestión comercial</span>
        </div>
      </div>
      <Link href="/negocio/configuracion" aria-label={`Mi cuenta: ${userName}`} className="flex shrink-0 items-center gap-3 rounded-lg">
        <span className="hidden text-right text-xs leading-[15px] sm:block"><span className="block font-medium">{userName}</span><span className="block text-muted">Administrador</span></span>
        <span className="flex size-8 items-center justify-center rounded-full bg-foreground"><FigmaIcon name="avatar" /></span>
      </Link>
    </header>
  );
}
