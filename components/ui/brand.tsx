import Link from "next/link";

export function Brand({ href = "/negocio/inicio", subtitle }: { href?: string; subtitle?: string }) {
  return (
    <Link href={href} aria-label="FinEz, inicio" className="inline-flex items-center gap-2 rounded-lg">
      <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-lg bg-primary text-lg font-bold text-white">F</span>
      <span>
        <span className="block text-[22px] leading-7 font-bold tracking-[-0.55px]">FinEz</span>
        {subtitle && <span className="block text-[10px] leading-4 font-semibold tracking-wide text-muted uppercase">{subtitle}</span>}
      </span>
    </Link>
  );
}
