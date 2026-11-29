"use client";

import { useState, type FormEvent } from "react";
import { AuthDialog, Field } from "@/modules/auth/presentation/auth-ui";
import type { Product } from "../domain/models";
import { useMerchant } from "./merchant-provider";
import { merchantBackendMessage, merchantService } from "../application/merchant-service";

const defaults: Omit<Product, "id" | "code"> = { name: "", type: "PRODUCT", category: "Abarrotes", unit: "Unidad", cashPrice: "", creditPrice: "", active: true, installments: true, single: true };
export function ProductDialog({ product, onClose }: { product?: Product; onClose: () => void }) {
  const { data, reload, canPersist } = useMerchant(); const [draft, setDraft] = useState<Omit<Product, "id" | "code">>(product ?? defaults);
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  const change = (field: keyof typeof draft, value: string | boolean) => setDraft((previous) => ({ ...previous, [field]: value }));
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!data || pending) return; setPending(true); setError("");
    try { await merchantService.saveProduct(data.storeId, draft, product?.id); await reload(); onClose(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo guardar el artículo."); }
    finally { setPending(false); }
  }
  return <AuthDialog title={product ? "Editar producto o servicio" : "Nuevo producto o servicio"} className="m-wide-dialog" onClose={() => { if (!pending) onClose(); }}><form onSubmit={save} noValidate><fieldset disabled={pending} className="m-form-grid">
    <div className="auth-field"><label htmlFor="product-type">Tipo de artículo</label><select id="product-type" value={draft.type} onChange={(e) => change("type", e.target.value)}><option value="PRODUCT">Producto</option><option value="SERVICE">Servicio</option></select></div>
    <Field id="product-name" label="Nombre comercial" hint="Nombre que aparecerá en el catálogo y en las ventas." required value={draft.name} onChange={(e) => change("name", e.target.value)} />
    <Field id="product-category" label="Categoría" hint="Agrupación comercial para buscar el artículo." required value={draft.category} onChange={(e) => change("category", e.target.value)} />
    <Field id="product-unit" label="Unidad de medida" hint="Por ejemplo: bolsa 5 kg, unidad, hora o servicio." required value={draft.unit} onChange={(e) => change("unit", e.target.value)} />
    <Field id="product-cash" label="Precio al contado (S/)" hint="Precio del artículo cuando se paga al contado." required type="number" min="0.01" step="0.01" value={draft.cashPrice} onChange={(e) => change("cashPrice", e.target.value)} />
    <Field id="product-credit" label="Precio de lista / crédito (S/)" hint="Precio de lista pactado para las ventas a crédito." required type="number" min="0.01" step="0.01" value={draft.creditPrice} onChange={(e) => change("creditPrice", e.target.value)} />
    <div className="m-span-all m-product-modes"><strong>Modalidades permitidas</strong><label><input type="checkbox" checked={draft.single} onChange={(e) => change("single", e.target.checked)} />Pago único</label><label><input type="checkbox" checked={draft.installments} onChange={(e) => change("installments", e.target.checked)} />Pago en cuotas</label></div>
    {error && <p role="alert" className="m-error m-span-all">{error}</p>}
    <div className="m-dialog-actions m-span-all"><button type="button" className="m-button secondary" onClick={onClose}>Cancelar</button><button className="m-button" type="submit" disabled={!canPersist || pending} title={!canPersist ? merchantBackendMessage : undefined}>{pending ? "Guardando…" : "Guardar artículo"}</button></div>
  </fieldset></form></AuthDialog>;
}
