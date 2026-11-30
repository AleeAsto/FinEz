import { expect, it } from "vitest";
import { signCustomerLink, verifyCustomerLink } from "../modules/auth/application/customer-link-token";

const now = 1_800_000_000_000;
const payload = { storeId: "40000000-0000-4000-8000-000000000001", customerId: "50000000-0000-4000-8000-000000000001", userId: "30000000-0000-4000-8000-000000000004", issuerId: "30000000-0000-4000-8000-000000000002", expiresAt: now + 600_000 };
const secret = "isolated-test-signing-key";

it("vincula el código a una identidad, emisor y ficha específicos", () => {
  expect(verifyCustomerLink(signCustomerLink(payload, secret), secret, now)).toEqual(payload);
});
it("rechaza manipulación, otra clave y códigos vencidos", () => {
  const token = signCustomerLink(payload, secret);
  const forged = Buffer.from(JSON.stringify({ ...payload, userId: payload.issuerId })).toString("base64url") + "." + token.split(".")[1];
  expect(() => verifyCustomerLink(forged, secret, now)).toThrow("inválido");
  expect(() => verifyCustomerLink(token, "other-key", now)).toThrow();
  expect(() => verifyCustomerLink(token, secret, payload.expiresAt)).toThrow("vencido");
});
