import type { Customer, Product, Workspace } from "../domain/models";
import { addMonths, simulateSale, today } from "../domain/finance";

export function emptyWorkspace(storeId: string): Workspace { return { version: 1, storeId, customers: [], products: [], sales: [], obligations: [], payments: [] }; }

export function createDemoWorkspace(storeId: string): Workspace {
  const workspace = emptyWorkspace(storeId);
  if (storeId !== "store-demo") return workspace;
  const day = Number(today().slice(8));
  const customers: Customer[] = [
    ["Juan Pérez Quispe", "45892104", "984102331", "1500", Math.max(1, day - 5)],
    ["María Torres Luján", "44829103", "991428900", "600", day],
    ["Carlos Vega", "10458821", "950119443", "800", 7],
    ["Rosa Huamán Silva", "72910482", "941782559", "1200", 20],
    ["Lucía Flores Vera", "71294801", "943002918", "1000", 15],
    ["Jorge Luis Paredes", "08472911", "912345876", "900", 24],
    ["Elena Castro Ríos", "47109283", "965222918", "850", 28],
  ].map(([name, document, phone, limit, payDay], index) => ({ id: `customer-${index + 1}`, name: String(name), document: String(document), phone: String(phone), limit: String(limit), payDay: Number(payDay), active: true, maxInstallments: 6, cutDay: Number(payDay) === 10 ? 9 : 10, annualRate: "28.5", annualLateRate: "12", note: index === 1 ? "Plazo quincenal" : "Plazo regular 30d" }));
  const products: Product[] = [
    ["Arroz Costeño Extra 5kg", "PRODUCT", "Abarrotes", "Bolsa 5kg", "26.50", "29.50", true],
    ["Aceite Primor Premium 1L", "PRODUCT", "Abarrotes", "Botella 1L", "11.20", "12.50", false],
    ["Licuadora Oster 2 Vel + Pulso", "PRODUCT", "Electrohogar", "Unidad", "185.00", "210.00", true],
    ["Servicio de mantenimiento de electrodomésticos", "SERVICE", "Servicios técnicos", "Servicio", "80.00", "92.00", true],
    ["Leche Gloria Azul Pack 6 und", "PRODUCT", "Lácteos", "Pack 6u", "24.00", "26.80", false],
    ["Balón de Gas GLP 10kg", "PRODUCT", "Combustibles", "Balón 10kg", "52.00", "58.00", true],
    ["Reparación y armado de muebles", "SERVICE", "Servicios técnicos", "Hora", "60.00", "70.00", false],
  ].map(([name, type, category, unit, cashPrice, creditPrice, installments], index) => ({ id: `product-${index + 1}`, code: `${type === "SERVICE" ? "SRV" : "PRD"}-${String(index + 1).padStart(5, "0")}`, name: String(name), type: type as Product["type"], category: String(category), unit: String(unit), cashPrice: String(cashPrice), creditPrice: String(creditPrice), installments: Boolean(installments), single: true, active: true }));
  workspace.customers = customers; workspace.products = products;
  customers.forEach((customer, index) => {
    const product = products[index % products.length];
    const items = index === 0 ? [products[0], products[2], products[1]].map((item, i) => ({ productId: item.id, name: item.name, code: item.code, cashPrice: item.cashPrice, creditPrice: item.creditPrice, quantity: [4, 1, 6][i] })) : [{ productId: product.id, name: product.name, code: product.code, cashPrice: product.cashPrice, creditPrice: product.creditPrice, quantity: index === 1 ? 12 : 2 }];
    const date = addMonths(`${today().slice(0, 7)}-05`, -2);
    const mode = index === 2 ? "SINGLE" : "INSTALLMENTS";
    const preview = simulateSale(customer, items, index === 0 ? "53.00" : "0", mode, 3, date);
    const sale = { ...preview, id: `sale-${index + 1}`, code: `VTA-${today().slice(0, 4)}-${String(78 + index * 7).padStart(3, "0")}`, customerId: customer.id };
    workspace.sales.push(sale);
    sale.schedule.forEach((row, rowIndex) => {
      const paid = index === 6 || (mode === "INSTALLMENTS" && rowIndex === 0);
      const obligation = { id: `${sale.id}-obligation-${row.number}`, saleId: sale.id, customerId: customer.id, number: row.number, dueDate: row.dueDate, capital: row.capital, interest: row.interest, amount: row.amount, annualRate: sale.annualRate, annualLateRate: sale.annualLateRate, paid };
      workspace.obligations.push(obligation);
      if (paid) workspace.payments.push({ id: `payment-${obligation.id}`, customerId: customer.id, obligationIds: [obligation.id], date: index === 6 ? today() : row.dueDate, amount: row.amount, capital: row.capital, interest: row.interest, lateInterest: "0.00", method: "CASH", receipt: `REC-${String(workspace.payments.length + 1).padStart(5, "0")}`, reference: "Cobro de demostración" });
    });
  });
  return workspace;
}
