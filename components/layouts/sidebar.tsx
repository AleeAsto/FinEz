import Link from "next/link";
import { FigmaIcon } from "@/components/ui/figma-icon";
import { BusinessSelector } from "@/components/layouts/business-selector";
import { Navigation } from "@/components/layouts/navigation";
import { merchantNavigation } from "@/modules/businesses/presentation/navigation";
import { useAuth } from "@/modules/auth/presentation/auth-provider";

export function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const { session, logout } = useAuth();
  return (
    <div className="flex h-full min-h-0 flex-col justify-between bg-surface shadow-sidebar">
      <div className="min-h-0 overflow-y-auto pb-4">
        <div className="flex h-(--header-height) items-center justify-between px-5">
          <Link href="/negocio/inicio" className="m-merchant-brand"><strong>FinEz</strong><span>GESTIÓN COMERCIAL</span></Link>
        </div>
        <BusinessSelector name={session?.store?.commercialName ?? ""} />
        <div className="pt-2"><Navigation items={merchantNavigation} onNavigate={onNavigate} /></div>
      </div>
      <div className="p-3">
        <button type="button" onClick={() => void logout()} style={{ color: "var(--danger, #dc2626)" }} className="flex min-h-9 w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-soft">
          <span className="flex w-5 justify-center"><FigmaIcon name="logout" /></span>Cerrar sesión
        </button>
      </div>
    </div>
  );
}
