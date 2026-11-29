"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import type { FinancialQuote, Workspace } from "../domain/models";
import { currency, dateLabel, decimal, sum } from "../domain/finance";

export function useFinancialQuote(storeId: string | undefined, customerId: string | undefined, date: string) {
  const key = `${storeId}:${customerId}:${date}`;
  const [state, setState] = useState<{ key: string; quote?: FinancialQuote; error?: string } | null>(null), [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!storeId || !customerId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    let active = true;
    apiRequest<FinancialQuote>(`/api/finance/quote?storeId=${storeId}&customerId=${customerId}&date=${date}`).then((quote) => { if (active) setState({ key, quote }); }).catch((e) => { if (active) setState({ key, error: e.message }); });
    return () => { active = false; };
  }, [storeId, customerId, date, key, attempt]);
  return { quote: state?.key === key ? state.quote : undefined, error: state?.key === key ? state.error : undefined, retry: () => { setState(null); setAttempt((n) => n + 1); } };
}
export function Liquidation({ data, quote, currencyCode }: { data: Workspace; quote: FinancialQuote; currencyCode: string }) {
  return <><div className="m-table-scroll"><table className="m-table"><thead><tr><th>VENTA / CUOTA</th><th>VENCIMIENTO</th><th>DÍAS 30/360</th><th>CAPITAL</th><th>COMP. ORDINARIO</th><th>COMP. ATRASO</th><th>MORA</th><th>TOTAL</th></tr></thead><tbody>{quote.rows.map((row) => {
    const q = data.obligations.find((q) => q.id === row.schedule_id), sale = data.sales.find((s) => s.id === q?.saleId);
    return <tr key={row.schedule_id}><td>{sale?.code} · {q?.number}<small>TED comp. {decimal(row.comp_ted).mul(100).toFixed(7)}% · mora {decimal(row.mora_ted).mul(100).toFixed(7)}%</small></td><td>{dateLabel(q?.dueDate ?? "")}</td><td>{row.days}</td><td>{currency(row.capital,currencyCode)}</td><td>{currency(row.ordinary,currencyCode)}</td><td>{currency(row.extra,currencyCode)}</td><td>{currency(row.mora,currencyCode)}</td><td>{currency(sum([row.capital,row.ordinary,row.extra,row.mora]),currencyCode)}</td></tr>;
  })}</tbody></table></div><div className="m-total-due"><strong>Total exigible</strong><strong>{currency(quote.amount,currencyCode)}</strong></div></>;
}
