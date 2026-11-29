import { Brand } from "@/components/ui/brand";
import { FigmaIcon } from "@/components/ui/figma-icon";
import { BusinessSelector } from "@/components/layouts/business-selector";
import { Navigation } from "@/components/layouts/navigation";
import { merchantNavigation } from "@/modules/businesses/presentation/navigation";
import { previewContext } from "@/modules/businesses/presentation/preview-context";

export function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div className="flex h-full min-h-0 flex-col justify-between bg-surface shadow-sidebar">
      <div className="min-h-0 overflow-y-auto pb-4">
        <div className="flex h-(--header-height) items-center justify-between px-5">
          <Brand />
        </div>
        <BusinessSelector name={previewContext.businessName} />
        <div className="pt-2"><Navigation items={merchantNavigation} onNavigate={onNavigate} /></div>
      </div>
      <div className="p-3">
        <button disabled title="Disponible cuando se implemente la autenticación" style={{ color: "var(--danger, #dc2626)" }} className="flex min-h-9 w-full cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-left text-sm">
          <span className="flex w-5 justify-center"><FigmaIcon name="logout" /></span>Cerrar sesión
        </button>
      </div>
    </div>
  );
}
