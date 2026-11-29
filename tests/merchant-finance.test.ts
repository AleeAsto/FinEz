import { describe, expect, it } from "vitest";
import { addMonths, commercialDays, cycle, decimal, money, settle, simulateSale, sum } from "../modules/merchant/domain/finance";
import type { Customer, SaleItem } from "../modules/merchant/domain/models";

const customer: Customer = { id: "c", name: "Caso académico", document: "12345678", phone: "999888777", active: true, limit: "1500.00", maxInstallments: 6, cutDay: 20, payDay: 26, annualRate: "24", annualLateRate: "12", note: "" };
const item: SaleItem = { productId: "p", name: "Artículo", code: "P1", quantity: 1, cashPrice: "480.00", creditPrice: "500.00" };

describe("Simulación financiera de las vistas del comerciante", () => {
  it("capitaliza la gracia, inicia en el mes siguiente y conserva el capital hasta cerrar en cero", () => {
    const sale = simulateSale(customer, [item], "0", "INSTALLMENTS", 3, "2026-09-15");
    expect(sale.graceDays).toBe(11);
    expect(sale.committed).toBe("483.17");
    expect(sale.schedule.map((row) => row.dueDate)).toEqual(["2026-10-26", "2026-11-26", "2026-12-26"]);
    expect(money(sum(sale.schedule.map((row) => row.capital)))).toBe(sale.committed);
    for (const row of sale.schedule) {
      expect(money(decimal(row.capital).plus(row.interest))).toBe(row.amount);
      expect(money(decimal(row.opening).minus(row.capital))).toBe(row.closing);
    }
    expect(sale.schedule.at(-1)?.closing).toBe("0.00");
  });
  it("reproduce el caso de pago único de 230 con tasa diaria 0.05% y cinco días de atraso", () => {
    const effectiveAnnualPercent = decimal("1.0005").pow(360).minus(1).mul(100).toString();
    const sale = simulateSale({ ...customer, annualRate: effectiveAnnualPercent, annualLateRate: "15", cutDay: 15, payDay: 25 }, [{ ...item, cashPrice: "230.00", creditPrice: "250.00" }], "0", "SINGLE", 1, "2026-08-02");
    expect(sale.schedule[0].amount).toBe("232.66");
    expect(sale.schedule[0].interest).toBe("2.66");
    const liquidation = settle({ id: "o", saleId: "s", customerId: "c", number: 1, dueDate: "2026-08-25", capital: "230.00", interest: "2.66", amount: "232.66", annualRate: effectiveAnnualPercent, annualLateRate: "15", paid: false }, "2026-08-30");
    expect(liquidation.extraInterest).toBe("0.58"); expect(liquidation.lateInterest).toBe("0.45"); expect(liquidation.amount).toBe("233.69");
  });
  it("resuelve tasa cero y ajusta los centavos de la última cuota", () => {
    const sale = simulateSale({ ...customer, annualRate: "0" }, [{ ...item, cashPrice: "100.00", creditPrice: "100.00" }], "0", "INSTALLMENTS", 3, "2026-09-15");
    expect(sale.schedule.map((row) => row.amount)).toEqual(["33.33", "33.33", "33.34"]);
    expect(sale.schedule.at(-1)?.closing).toBe("0.00");
  });
  it("traslada compras posteriores al corte y maneja fin de mes sin sumar 30 días reales", () => {
    expect(cycle("2026-09-20", 20, 26).cutDate).toBe("2026-09-20");
    expect(cycle("2026-09-21", 20, 26).baseDueDate).toBe("2026-10-26");
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2026-12-25", 1)).toBe("2027-01-25");
    expect(commercialDays("2026-09-30", "2026-10-31")).toBe(30);
  });
  it("rechaza cantidades, iniciales y fechas inválidas antes de producir una cuota", () => {
    expect(() => simulateSale(customer, [{ ...item, quantity: -1 }], "0", "SINGLE", 1, "2026-09-15")).toThrow();
    expect(() => simulateSale(customer, [item], "500", "INSTALLMENTS", 3, "2026-09-15")).toThrow();
    expect(() => simulateSale(customer, [item], "0", "INSTALLMENTS", 10, "2026-09-15")).toThrow();
    expect(() => simulateSale(customer, [item], "0", "SINGLE", 1, "2026-02-31")).toThrow();
  });
});

it("pago único no hereda el selector de cuotas y admite cantidades con tres decimales", () => {
  const sale = simulateSale({ ...customer, maxInstallments: 1 }, [{ ...item, quantity: 1.125 }], "0", "SINGLE", 3, "2026-09-15");
  expect(sale.principal).toBe("540.00");
  expect(sale.schedule).toHaveLength(1);
  expect(() => simulateSale(customer, [{ ...item, quantity: 1.0001 }], "0", "SINGLE", 1, "2026-09-15")).toThrow("tres decimales");
});
