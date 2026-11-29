import { FigmaIcon } from "@/components/ui/figma-icon";

export function BusinessSelector({ name }: { name: string }) {
  return (
    <div className="px-3 py-2">
      <label className="relative block rounded-lg bg-soft p-2 shadow-panel">
        <span className="block text-[11px] leading-[14px] font-bold tracking-[0.55px] text-muted uppercase">Comercio activo</span>
        <select aria-label="Negocio activo" defaultValue={name} className="block w-full cursor-pointer appearance-none bg-transparent pr-5 text-sm leading-5 font-semibold text-foreground">
          <option value={name}>{name}</option>
        </select>
        <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2"><FigmaIcon name="selector" /></span>
      </label>
    </div>
  );
}
