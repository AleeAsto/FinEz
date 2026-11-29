import { Brand } from "@/components/ui/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="grid w-full max-w-245 overflow-hidden rounded-xl bg-surface shadow-xl md:min-h-120 md:grid-cols-12">
        <aside className="flex flex-col justify-between gap-12 bg-primary p-8 text-white md:col-span-5">
          <Brand href="/login" />
          <p className="text-[28px] leading-[35px] font-bold tracking-[-0.56px]">Simplifica la gestión de créditos de tu negocio.</p>
          <p className="text-sm leading-6 text-white/70">FinEz · Gestión comercial</p>
        </aside>
        <div className="flex flex-col justify-center p-8 md:col-span-7 md:p-12">{children}</div>
      </div>
    </main>
  );
}
