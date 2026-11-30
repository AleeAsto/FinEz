import { expect, it } from "vitest";
import { capSchema } from "../modules/merchant/application/financial-validation";
import { capStatus, percentage, rateCapFormSchema, rateCapPayload } from "../modules/rate-caps/application/rate-cap-service";

const form = {
  currency: "PEN", valid_from: "2026-11-01", valid_until: "2027-05-01",
  compensatoryPercent: "114.13", source_url: "https://example.test/academic-fixture",
  source_reference: "Fixture académico; no es un tope vigente verificado", published_at: "",
};

it("convierte porcentajes a fracciones y deriva el máximo moratorio sin errores binarios", () => {
  const payload = rateCapPayload(form);
  expect(payload.max_compensatory_tea).toBe("1.1413000000000000");
  expect(payload.max_moratory_tea).toBe("0.1711950000000000");
  expect(payload).not.toHaveProperty("published_at");
  expect(percentage(payload.max_moratory_tea)).toBe("17.1195");
  const precise = rateCapPayload({ ...form, compensatoryPercent: "123.123456789123" });
  expect(precise.max_compensatory_tea).toBe("1.2312345678912300");
  expect(precise.max_moratory_tea).toBe("0.1846851851836845");
});

it("rechaza porcentajes y fuentes inválidos con errores de validación", () => {
  for (const compensatoryPercent of ["", "NaN", "-1", "0", "1e2", "1000", "1.1234567891234"]) {
    expect(rateCapFormSchema.safeParse({ ...form, compensatoryPercent }).success).toBe(false);
  }
  expect(rateCapFormSchema.safeParse({ ...form, source_url: "http://example.test" }).success).toBe(false);
  expect(rateCapFormSchema.safeParse({ ...form, source_reference: " " }).success).toBe(false);
  expect(rateCapFormSchema.safeParse({ ...form, valid_until: form.valid_from }).success).toBe(false);
  const payload = rateCapPayload(form);
  expect(capSchema.safeParse({ ...payload, max_moratory_tea: "0.15" }).success).toBe(false);
  expect(capSchema.safeParse({ ...payload, max_compensatory_tea: "NaN" }).success).toBe(false);
});

it("incluye el inicio de vigencia y excluye el final", () => {
  expect(capStatus(form, "2026-10-31")).toBe("Próximo");
  expect(capStatus(form, "2026-11-01")).toBe("Vigente");
  expect(capStatus(form, "2027-04-30")).toBe("Vigente");
  expect(capStatus(form, "2027-05-01")).toBe("Vencido");
});
