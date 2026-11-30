"use client";

import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useId, type ReactNode } from "react";
import { FieldHelp } from "@/modules/auth/presentation/auth-ui";

export function PageHeading({ title, description, children, eyebrow, titleBadge }: { title: string; description?: string; children?: ReactNode; eyebrow?: string; titleBadge?: ReactNode }) {
  return <div className="m-page-heading">{eyebrow && <p className="m-eyebrow">{eyebrow}</p>}<div><div><div className="m-title-with-badge"><h1>{title}</h1>{titleBadge}</div>{description && <p>{description}</p>}</div>{children && <div className="m-heading-actions">{children}</div>}</div></div>;
}
export function SearchBox({ label, placeholder, value, onChange }: { label: string; placeholder: string; value: string; onChange: (value: string) => void }) {
  const helpId = useId();
  return <div className="m-search"><Search size={17} /><input type="search" aria-describedby={helpId} aria-label={label} placeholder={placeholder} value={value} onChange={(event) => onChange(event.target.value)} /><FieldHelp id={helpId} label={label} text="Escribe parte de los datos indicados para filtrar la lista. Borra el texto para volver a mostrar todos los registros." /></div>;
}
export function Tabs({ options, value, onChange, label = "Filtros" }: { options: { value: string; label: string; count?: number }[]; value: string; onChange: (value: string) => void; label?: string }) {
  return <div className="m-tabs" role="group" aria-label={label}>{options.map((option) => <button key={option.value} type="button" aria-pressed={value === option.value} className={value === option.value ? "selected" : ""} onClick={() => onChange(option.value)}>{option.label}{option.count !== undefined && <span>{option.count}</span>}</button>)}</div>;
}
export function Pagination({ page, total, size, onChange, noun = "registros" }: { page: number; total: number; size: number; onChange: (page: number) => void; noun?: string }) {
  const pages = Math.max(1, Math.ceil(total / size)); const current = Math.min(page, pages);
  return <div className="m-pagination"><p>Mostrando <strong>{total ? (current - 1) * size + 1 : 0} a {Math.min(current * size, total)}</strong> de <strong>{total}</strong> {noun}</p><nav aria-label={`Paginación de ${noun}`}><button type="button" disabled={current <= 1} onClick={() => onChange(current - 1)}><ChevronLeft size={13} />Anterior</button>{Array.from({ length: Math.min(pages, 5) }, (_, index) => Math.max(1, Math.min(current - 2, pages - 4)) + index).map((number) => <button key={number} type="button" className={current === number ? "selected" : ""} aria-label={`Página ${number}`} aria-current={current === number ? "page" : undefined} onClick={() => onChange(number)}>{number}</button>)}<button type="button" disabled={current >= pages} onClick={() => onChange(current + 1)}>Siguiente<ChevronRight size={13} /></button></nav></div>;
}
export function Badge({ children, tone = "blue" }: { children: ReactNode; tone?: "blue" | "green" | "red" | "amber" | "gray" }) { return <span className={`m-badge ${tone}`}>{children}</span>; }
export function Progress({ value }: { value: number }) { const percent = Math.max(0, Math.min(value, 100)); return <div className="m-progress" role="progressbar" aria-label="Crédito consumido" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${percent}%` }} /></div>; }
export function EmptyRow({ columns, children = "No se encontraron registros." }: { columns: number; children?: ReactNode }) { return <tr><td colSpan={columns} className="m-empty">{children}</td></tr>; }
export function ConfirmDialogContent({ text, pending, onCancel, onConfirm }: { text: string; pending: boolean; onCancel: () => void; onConfirm: () => void }) { return <><p className="m-dialog-description">{text}</p><div className="m-dialog-actions"><button type="button" className="m-button secondary" disabled={pending} onClick={onCancel}>Cancelar</button><button type="button" className="m-button danger" disabled={pending} onClick={onConfirm}>{pending ? "Guardando…" : "Confirmar"}</button></div></>; }
export const matches = (query: string, ...values: string[]) => values.join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(query.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase());
export function exportCSV(filename: string, headings: string[], rows: (string | number)[][]) {
  const cell = (value: string | number) => { const text = String(value); return `"${(/^[=+\-@\t\r]/.test(text) ? "'" : "") + text.replaceAll('"', '""')}"`; };
  const content = "\uFEFF" + [headings, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
