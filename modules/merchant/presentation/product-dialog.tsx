"use client";

import { useState, type FormEvent } from "react";
import { AuthDialog, Field, FieldHelp } from "@/modules/auth/presentation/auth-ui";
import type { Product, ProductInput } from "../domain/models";
import { ProductImage } from "./product-image";
import { useMerchant } from "./merchant-provider";
import { merchantBackendMessage, merchantService } from "../application/merchant-service";

const defaults: ProductInput = { name: "", code: "", description: "", brand: "", supplier: "", imageUrl: "", type: "PRODUCT", category: "Abarrotes", unit: "Unidad", cashPrice: "", creditPrice: "", active: true, installments: true, single: true };
export function ProductDialog({ product, onClose }: { product?: Product; onClose: () => void }) {
  const { data, reload, canPersist } = useMerchant(); const [draft, setDraft] = useState<ProductInput>(product ?? defaults);
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  const [imageError, setImageError] = useState("");
  const change = (field: keyof typeof draft, value: string | boolean) => setDraft((previous) => ({ ...previous, [field]: value }));
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!data || pending) return;
    const imageUrl = draft.imageUrl?.trim();
    if (imageUrl) {
      try { if (new URL(imageUrl).protocol !== "https:" || !imageUrl.startsWith("https://") || imageUrl.length > 255) throw new Error(); }
      catch { setImageError("Ingresa una URL HTTPS válida de hasta 255 caracteres."); document.getElementById("product-image")?.focus(); return; }
    }
    setImageError(""); setPending(true); setError("");
    try { await merchantService.saveProduct(data.storeId, draft, product?.id); await reload(); onClose(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo guardar el artículo."); }
    finally { setPending(false); }
  }
  return <AuthDialog title={product ? "Editar producto o servicio" : "Nuevo producto o servicio"} className="m-wide-dialog" onClose={() => { if (!pending) onClose(); }}><form onSubmit={save} noValidate><fieldset disabled={pending} className="m-form-grid">
    <div className="auth-field"><div className="auth-field-label"><label htmlFor="product-type">Tipo de artículo</label><FieldHelp id="product-type-hint" label="Tipo de artículo" text="Selecciona producto para un bien físico o servicio para una prestación." /></div><select id="product-type" aria-describedby="product-type-hint" value={draft.type} onChange={(e) => change("type", e.target.value)}><option value="PRODUCT">Producto</option><option value="SERVICE">Servicio</option></select></div>
    <Field id="product-name" label="Nombre comercial" hint="Nombre que aparecerá en el catálogo y en las ventas." required maxLength={120} value={draft.name} onChange={(e) => change("name", e.target.value)} />
    <Field id="product-code" label="Código del artículo" hint="Identificador propio, único dentro de tu negocio. Déjalo vacío si no utilizas códigos." optional maxLength={40} value={draft.code ?? ""} onChange={(e) => change("code", e.target.value)} />
    <Field id="product-brand" label="Marca" hint="Marca comercial del producto o del servicio, si corresponde." optional maxLength={80} value={draft.brand ?? ""} onChange={(e) => change("brand", e.target.value)} />
    <Field id="product-supplier" className="m-span-all" label="Proveedor" hint="Nombre del proveedor o prestador, cuando corresponda." optional maxLength={160} value={draft.supplier ?? ""} onChange={(e) => change("supplier", e.target.value)} />
    <div className="auth-field m-span-all"><div className="auth-field-label"><label htmlFor="product-description">Descripción <span className="auth-optional">(Opcional)</span></label><FieldHelp id="product-description-hint" label="Descripción" text="Características o alcance del artículo, hasta 120 caracteres." /></div><textarea id="product-description" className="m-product-description" aria-describedby="product-description-hint" maxLength={120} rows={3} value={draft.description ?? ""} onChange={(e) => change("description", e.target.value)} /></div>
    <div className="m-span-all m-product-image-field"><Field id="product-image" label="Imagen (URL HTTPS)" hint="Pega el enlace público HTTPS de una imagen, hasta 255 caracteres. La imagen se mostrará en el catálogo; puedes quitarla dejando el campo vacío." optional type="url" maxLength={255} error={imageError} value={draft.imageUrl ?? ""} placeholder="https://ejemplo.com/imagen.jpg" onChange={(e) => { change("imageUrl", e.target.value); setImageError(""); }} /><div className="m-product-image-preview"><ProductImage url={draft.imageUrl} name={draft.name || "Vista previa del artículo"} /><span>Vista previa<small>La imagen debe ser accesible mediante un enlace público.</small></span></div></div>
    <Field id="product-category" label="Categoría" hint="Agrupación comercial para buscar el artículo." required value={draft.category} onChange={(e) => change("category", e.target.value)} />
    <Field id="product-unit" label="Unidad de medida" hint="Por ejemplo: bolsa 5 kg, unidad, hora o servicio." required value={draft.unit} onChange={(e) => change("unit", e.target.value)} />
    <Field id="product-cash" label="Precio al contado (S/)" hint="Precio del artículo cuando se paga al contado." required type="number" min="0.01" step="0.01" value={draft.cashPrice} onChange={(e) => change("cashPrice", e.target.value)} />
    <Field id="product-credit" label="Precio de lista / crédito (S/)" hint="Precio de lista pactado para las ventas a crédito." required type="number" min="0.01" step="0.01" value={draft.creditPrice} onChange={(e) => change("creditPrice", e.target.value)} />
    <div className="m-span-all m-product-modes"><strong>Modalidades permitidas</strong><label><input type="checkbox" checked={draft.single} onChange={(e) => change("single", e.target.checked)} />Pago único</label><label><input type="checkbox" checked={draft.installments} onChange={(e) => change("installments", e.target.checked)} />Pago en cuotas</label></div>
    {error && <p role="alert" className="m-error m-span-all">{error}</p>}
    <div className="m-dialog-actions m-span-all"><button type="button" className="m-button secondary" onClick={onClose}>Cancelar</button><button className="m-button" type="submit" disabled={!canPersist || pending} title={!canPersist ? merchantBackendMessage : undefined}>{pending ? "Guardando…" : "Guardar artículo"}</button></div>
  </fieldset></form></AuthDialog>;
}
