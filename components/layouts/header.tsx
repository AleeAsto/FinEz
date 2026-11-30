import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { FigmaIcon } from "@/components/ui/figma-icon";
import { isActiveRoute } from "@/lib/navigation";
import { useAuth } from "@/modules/auth/presentation/auth-provider";

export function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { session } = useAuth();
  const helpActive = isActiveRoute(usePathname(), "/negocio/ayuda");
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
      <div className="flex shrink-0 items-center gap-3 sm:gap-5">
        <Link href="/negocio/ayuda" aria-label="Ayuda" aria-current={helpActive ? "page" : undefined} title="Ayuda" className={`flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-lg px-3 text-xs transition-colors ${helpActive ? "bg-primary text-white" : "text-muted hover:bg-soft hover:text-foreground"}`}>
          <FigmaIcon name="help" className={helpActive ? "brightness-0 invert" : "brightness-0 opacity-70"} />
          <span className="hidden sm:block">Ayuda</span>
        </Link>
        <Link href="/negocio/configuracion" aria-label={`Mi cuenta: ${userName}`} className="flex shrink-0 items-center gap-3 rounded-lg">
        <span className="hidden text-right text-xs leading-[15px] sm:block"><span className="block font-medium">{userName}</span><span className="block text-muted">Administrador</span></span>
        <span className="flex size-8 items-center justify-center rounded-full bg-foreground"><FigmaIcon name="avatar" /></span>
        </Link>
      </div>
    </header>
  );
}
