"use client";

import { useState, type FormEvent } from "react";
import { AuthDialog, Field, FieldHelp } from "@/modules/auth/presentation/auth-ui";
import type { Product, ProductInput } from "../domain/models";
import { ProductImage } from "./product-image";
import { useMerchant } from "./merchant-provider";
import { merchantBackendMessage, merchantService } from "../application/merchant-service";
import { productSchema } from "../application/financial-validation";
import { SelectField, ControlHelp } from "./conditions-editor";

const defaults: ProductInput = { code: "", name: "", type: "PRODUCT", category: "", unit: "Unidad", cashPrice: "", creditPrice: "", active: true, installments: true, single: true, description: "", brand: "", supplier: "", imageUrl: "" };
export function ProductDialog({ product, onClose }: { product?: Product; onClose: () => void }) {
  const { data, reload, canPersist } = useMerchant(); const [draft, setDraft] = useState<ProductInput>(product ?? defaults);
  const [pending, setPending] = useState(false), [error, setError] = useState("");
  const [imageError, setImageError] = useState("");
  const change = (field: keyof typeof draft, value: string | boolean) => setDraft((previous) => ({ ...previous, [field]: value }));
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!data || pending) return;
    const imageUrl = draft.imageUrl?.trim();
    if (imageUrl) {
      try { if (new URL(imageUrl).protocol !== "https:" || !imageUrl.startsWith("https://") || imageUrl.length > 255) throw new Error(); }
      catch { setImageError("Ingresa una URL HTTPS válida de hasta 255 caracteres."); document.getElementById("product-image")?.focus(); return; }
    }
    setImageError("");
    const parsed = productSchema.safeParse({ item_type: draft.type, name: draft.name, code: draft.code, category: draft.category, unit: draft.unit, description: draft.description ?? "", brand: draft.brand ?? "", supplier: draft.supplier ?? "", image_url: draft.imageUrl?.trim() ?? "", cash_price: draft.cashPrice, credit_price: draft.creditPrice, allow_single_payment: draft.single, allow_installments: draft.installments });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    setPending(true); setError("");
    try { await merchantService.saveProduct(data.storeId, draft, product?.id); await reload(); onClose(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo guardar el artículo."); }
    finally { setPending(false); }
  }
  return <AuthDialog title={product ? "Editar producto o servicio" : "Nuevo producto o servicio"} className="m-wide-dialog" onClose={() => { if (!pending) onClose(); }}><form onSubmit={save} noValidate><fieldset disabled={pending} className="m-form-grid">
    <SelectField id="product-type" label="Tipo de artículo" hint="Distingue bienes físicos de prestaciones de servicio; no controla stock." value={draft.type} onChange={(e) => change("type", e.target.value)}><option value="PRODUCT">Producto</option><option value="SERVICE">Servicio</option></SelectField>
    <Field id="product-name" label="Nombre comercial" hint="Nombre que aparecerá en el catálogo y en las nuevas ventas." required maxLength={120} value={draft.name} onChange={(e) => change("name", e.target.value)} />
    <Field id="product-code" label="Código del artículo" hint="Código interno opcional, único dentro del negocio." optional maxLength={40} value={draft.code ?? ""} onChange={(e) => change("code", e.target.value)} />
    <Field id="product-category" label="Categoría" hint="Agrupación comercial para buscar el artículo." optional maxLength={80} value={draft.category} onChange={(e) => change("category", e.target.value)} />
    <Field id="product-unit" label="Unidad de medida" hint="Por ejemplo: kilogramo, unidad, hora o servicio." required maxLength={30} value={draft.unit} onChange={(e) => change("unit", e.target.value)} />
    <Field id="product-brand" label="Marca" hint="Marca del producto o nombre de la línea de servicio, si corresponde." optional maxLength={80} value={draft.brand ?? ""} onChange={(e) => change("brand", e.target.value)} />
    <div className="auth-field m-span-all"><div className="auth-field-label"><label htmlFor="product-description">Descripción <span className="auth-optional">(Opcional)</span></label><FieldHelp id="product-description-hint" label="Descripción" text="Características o alcance del artículo, hasta 120 caracteres." /></div><textarea id="product-description" className="m-product-description" aria-describedby="product-description-hint" maxLength={120} rows={3} value={draft.description ?? ""} onChange={(e) => change("description", e.target.value)} /></div>
    <Field id="product-supplier" label="Proveedor" hint="Nombre del proveedor, si corresponde al artículo." optional maxLength={160} value={draft.supplier ?? ""} onChange={(e) => change("supplier", e.target.value)} />
    <div className="m-span-all m-product-image-field"><Field id="product-image" label="Imagen (URL HTTPS)" hint="Pega el enlace público HTTPS de una imagen, hasta 255 caracteres. La imagen se mostrará en el catálogo; puedes quitarla dejando el campo vacío." optional type="url" maxLength={255} error={imageError} value={draft.imageUrl ?? ""} placeholder="https://ejemplo.com/imagen.jpg" onChange={(e) => { change("imageUrl", e.target.value); setImageError(""); }} /><div className="m-product-image-preview"><ProductImage url={draft.imageUrl} name={draft.name || "Vista previa del artículo"} /><span>Vista previa<small>La imagen debe ser accesible mediante un enlace público.</small></span></div></div>
    <Field id="product-cash" label="Precio al contado" hint="Importe unitario base del capital financiado, antes de restar la inicial." required type="number" min="0.01" step="0.01" value={draft.cashPrice} onChange={(e) => change("cashPrice", e.target.value)} />
    <Field id="product-credit" label="Precio de lista / crédito" hint="Referencia comercial igual o mayor al contado. No se suma como otro interés ni sustituye la base al contado." required type="number" min="0.01" step="0.01" value={draft.creditPrice} onChange={(e) => change("creditPrice", e.target.value)} />
    <div className="m-span-all m-product-modes"><strong>Modalidades permitidas</strong><label><input type="checkbox" aria-describedby="product-single-hint" checked={draft.single} onChange={(e) => change("single", e.target.checked)} />Pago único</label><ControlHelp id="product-single" label="Pago único" text="Permite incluir el artículo en ventas que se cancelan íntegramente en su vencimiento." /><label><input type="checkbox" aria-describedby="product-installments-hint" checked={draft.installments} onChange={(e) => change("installments", e.target.checked)} />Pago en cuotas</label><ControlHelp id="product-installments" label="Pago en cuotas" text="Permite financiarlo mediante cronograma francés. Habilita al menos una modalidad." /></div>
    {error && <p role="alert" className="m-error m-span-all">{error}</p>}
    <div className="m-dialog-actions m-span-all"><button className="m-button" type="submit" disabled={!canPersist || pending} title={!canPersist ? merchantBackendMessage : undefined}>{pending ? "Guardando…" : "Guardar artículo"}</button></div>
  </fieldset></form></AuthDialog>;
}
