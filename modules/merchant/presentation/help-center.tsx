"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookOpen, ChevronDown, CircleHelp, Info } from "lucide-react";
import { FieldHelp } from "@/modules/auth/presentation/auth-ui";
import { matches, PageHeading, SearchBox } from "./ui";

const guides = [
  {
    title: "Prepara tu negocio", href: "/negocio/configuracion", link: "Ir a configuración",
    steps: ["Confirma el negocio activo en el selector del menú.", "Revisa sus datos, moneda y condiciones de crédito en Configuración.", "Define los valores por defecto para los nuevos clientes. Cada cliente conserva sus condiciones pactadas."],
  },
  {
    title: "Registra clientes y productos", href: "/negocio/clientes", link: "Ir a clientes",
    steps: ["En Clientes, registra al cliente y comprueba su identidad antes de vincular su acceso.", "Revisa su moneda, límite de crédito, tasas, plazo y días de corte y pago.", "En Productos y servicios, registra los artículos, precios y modalidades de crédito que ofrecerás."],
  },
  {
    title: "Crea una venta a crédito", href: "/negocio/ventas/nueva", link: "Crear una venta",
    steps: ["Selecciona un cliente activo y agrega los productos o servicios con sus cantidades.", "Elige pago único o cuotas, según las modalidades disponibles, y completa las condiciones de la operación.", "Revisa la simulación, los vencimientos y el crédito disponible antes de registrar la venta. Consulta después su detalle en Ventas a crédito."],
  },
  {
    title: "Consulta y registra cobros", href: "/negocio/cobros", link: "Ir a cobros",
    steps: ["Consulta las obligaciones del cliente en Cobros o su listado de pago al corte en Ventas a crédito.", "Cuando recibas el dinero, registra la fecha efectiva de pago y revisa la liquidación actualizada.", "Completa el medio y, si corresponde, la referencia. Confirma el total exigible y revisa el registro en el historial de pagos."],
  },
];

const questions = [
  { topic: "Clientes", question: "¿Cómo doy acceso a un cliente a su cuenta?", answer: "Registra al cliente por su DNI y comprueba presencialmente su identidad y sus datos antes de vincularlo. Si ya tiene una cuenta, conserva su acceso. Si se crea una nueva, recibe una contraseña provisional que debe cambiar. Desde el portal solo puede consultar su propia información." },
  { topic: "Clientes", question: "¿Por qué no puedo registrar una venta?", answer: "Comprueba que el cliente y los artículos estén activos, que todos los artículos permitan la modalidad elegida y que el plazo respete las condiciones del cliente. El capital de la operación debe caber en su crédito disponible. Revisa también el mensaje de validación junto al campo indicado." },
  { topic: "Ventas", question: "¿Cuál es la diferencia entre pago único y cuotas?", answer: "En pago único, la deuda vence en una sola fecha y el interés se calcula por los días correspondientes. En cuotas se genera un cronograma con el método francés. Revisa el capital, interés, total y vencimientos en la simulación antes de confirmar." },
  { topic: "Ventas", question: "¿Qué significa un periodo de gracia?", answer: "Es el periodo acordado antes de empezar a pagar las cuotas. En la gracia total, los intereses se suman al capital financiado; por eso puede aumentar la deuda. Revisa el cronograma y el capital tras la gracia antes de registrar la venta." },
  { topic: "Ventas", question: "¿Dónde consulto el cronograma y los listados al corte?", answer: "En Ventas a crédito puedes abrir el detalle de una venta para revisar sus vencimientos y cronograma. En la pestaña Listados de pago al corte puedes consultar el ciclo del cliente, sus obligaciones y el importe pactado al corte. Las compras posteriores al corte corresponden al siguiente ciclo." },
  { topic: "Cobros", question: "¿Por qué cambia el importe si el cliente paga tarde?", answer: "La liquidación se actualiza según la fecha efectiva de pago y el vencimiento de cada obligación. Puede incluir interés compensatorio adicional e interés moratorio, mostrados por separado. El listado histórico al corte conserva los importes originales." },
  { topic: "Cobros", question: "¿Puedo registrar un pago parcial o un adelanto?", answer: "El flujo actual exige liquidar el total de las obligaciones exigibles del cliente a la fecha efectiva del pago. No admite pagos ordinarios parciales ni excedentes. El prepago de obligaciones futuras está fuera del alcance actual." },
  { topic: "Cobros", question: "¿FinEz realiza transferencias o cobra al cliente?", answer: "FinEz registra los pagos que tu negocio ya recibió. Elige el medio real de recepción, como efectivo, billetera o transferencia, e indica una referencia si corresponde. Registrar el cobro no mueve dinero ni genera una factura." },
  { topic: "Cobros", question: "¿Cuándo se recupera el crédito disponible?", answer: "Al registrar el cobro, el pago se distribuye entre mora, interés compensatorio y capital, en ese orden. La parte aplicada al capital libera crédito disponible; los intereses pagados no aumentan el límite autorizado." },
  { topic: "Configuración", question: "¿Cambiar las tasas del negocio modifica ventas anteriores?", answer: "Los valores por defecto de Configuración se utilizan al crear clientes nuevos. Cada cliente tiene sus propias condiciones y cada venta conserva las condiciones históricas pactadas. Cambiar los valores por defecto no recalcula las ventas anteriores." },
  { topic: "Uso del sistema", question: "¿Cómo cambio de negocio?", answer: "Usa el selector de negocio del menú lateral y elige un establecimiento al que tengas acceso. Comprueba el nombre del negocio activo antes de registrar datos. Los clientes, productos y operaciones de cada negocio se mantienen separados." },
  { topic: "Uso del sistema", question: "¿Qué hago si aparece un error al guardar?", answer: "Lee el mensaje y revisa los campos indicados y tu conexión. Si ocurrió durante una venta o un cobro, comprueba primero el historial para saber si la operación quedó registrada antes de volver a intentarlo. Si tu sesión venció, inicia sesión de nuevo." },
];

export function HelpCenter() {
  const [query, setQuery] = useState("");
  const filtered = questions.filter((item) => matches(query, item.topic, item.question, item.answer));

  return <div className="m-help-page">
    <PageHeading title="Ayuda" description="Guías y respuestas para gestionar el crédito de tu negocio con FinEz." />

    <section className="m-help-intro" aria-labelledby="help-context-title">
      <span className="m-help-icon"><Info size={22} aria-hidden="true" /></span>
      <div><h2 id="help-context-title">Ayuda justo donde la necesitas</h2><p>En los formularios, coloca el cursor sobre el ícono de información o selecciónalo con el teclado o con un toque. Encontrarás indicaciones y ejemplos para completar cada campo.</p>
        <div className="m-help-example"><span>Prueba este ícono</span><FieldHelp id="help-example-hint" label="Ejemplo de ayuda" text="Cada campo tiene su propia indicación. Por ejemplo: escribe el DNI con 8 dígitos, sin espacios ni guiones. Puedes cerrar esta ayuda con Escape." /></div>
      </div>
    </section>

    <section aria-labelledby="help-guides-title">
      <div className="m-help-section-title"><BookOpen size={20} aria-hidden="true" /><h2 id="help-guides-title">Guía de uso</h2></div>
      <p className="m-help-description">Sigue estos pasos para completar tus primeras operaciones.</p>
      <div className="m-help-guides">{guides.map((guide, index) => <article className="m-panel m-help-guide" key={guide.title}>
        <div className="m-help-guide-heading"><span>{index + 1}</span><h3>{guide.title}</h3></div>
        <ol>{guide.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        <Link href={guide.href}>{guide.link}<ArrowRight size={15} aria-hidden="true" /></Link>
      </article>)}</div>
    </section>

    <section className="m-panel m-help-faq" aria-labelledby="help-faq-title">
      <div className="m-help-section-title"><CircleHelp size={20} aria-hidden="true" /><h2 id="help-faq-title">Preguntas frecuentes</h2></div>
      <p className="m-help-description">Busca por tema o escribe una palabra de tu consulta.</p>
      <SearchBox label="Buscar en preguntas frecuentes" placeholder="Ej. tasas, pagos, clientes…" value={query} onChange={setQuery} />
      <p className="m-help-results" role="status">{filtered.length} {filtered.length === 1 ? "pregunta encontrada" : "preguntas encontradas"}</p>
      <div className="m-help-questions">{filtered.map((item) => <details key={item.question}>
        <summary><span><small>{item.topic}</small>{item.question}</span><ChevronDown size={18} aria-hidden="true" /></summary>
        <p>{item.answer}</p>
      </details>)}</div>
      {filtered.length === 0 && <div className="m-help-empty"><p>No encontramos preguntas con «{query}». Prueba con otra palabra o revisa todas las preguntas.</p><button type="button" className="m-button secondary" onClick={() => setQuery("")}>Ver todas las preguntas</button></div>}
    </section>
  </div>;
}
