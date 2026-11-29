export type Money = string;
export type SaleMode = "INSTALLMENTS" | "SINGLE";
export interface CreditConditions {
  currency: "PEN" | "USD"; credit_limit: Money; max_installments: number; cutoff_day: number; cutoff_time: string; payment_day: number;
  comp_rate_type: "EFFECTIVE" | "NOMINAL"; comp_rate_value: string; comp_period_days: number; comp_capitalization_days: number | null;
  mora_rate_type: "EFFECTIVE" | "NOMINAL"; mora_rate_value: string; mora_period_days: number; mora_capitalization_days: number | null;
}
export interface Customer {
  id: string; name: string; document: string; phone: string; active: boolean;
  limit: Money; maxInstallments: number; cutDay: number; payDay: number;
  annualRate: string; annualLateRate: string; note: string;
  currency?: "PEN" | "USD"; cutoffTime?: string; conditions?: CreditConditions;
  email?: string; portalLinked?: boolean;
}
export interface Product {
  id: string; code: string; name: string; type: "PRODUCT" | "SERVICE";
  category: string; unit: string; cashPrice: Money; creditPrice: Money;
  installments: boolean; single: boolean; active: boolean;
  description?: string; brand?: string; supplier?: string; imageUrl?: string;
}
export type ProductInput = Omit<Product, "id" | "code"> & { code?: string };
export interface SaleItem { productId: string; name: string; code: string; quantity: number; cashPrice: Money; creditPrice: Money; }
export interface ScheduleRow { number: number; dueDate: string; opening: Money; interest: Money; capital: Money; amount: Money; closing: Money; }
export interface Sale {
  currency?: "PEN" | "USD";
  purchasedAt?: string; conditions?: CreditConditions;
  id: string; code: string; customerId: string; date: string; mode: SaleMode;
  items: SaleItem[]; total: Money; downPayment: Money; principal: Money;
  graceInterest: Money; committed: Money; annualRate: string; annualLateRate: string;
  cutDate: string; baseDueDate: string; graceDays: number; schedule: ScheduleRow[];
}
export interface Obligation {
  currency?: "PEN" | "USD";
  id: string; saleId: string; customerId: string; number: number; dueDate: string;
  capital: Money; interest: Money; amount: Money; annualRate: string; annualLateRate: string; paid: boolean;
}
export interface Payment {
  currency?: "PEN" | "USD";
  id: string; customerId: string; obligationIds: string[]; date: string;
  amount: Money; capital: Money; interest: Money; lateInterest: Money;
  allocations?: PaymentAllocation[];
  method: "CASH" | "CARD" | "TRANSFER"; receipt: string; reference: string;
}
export interface PaymentAllocation { schedule_id: string; concept: "MORA" | "COMPENSATORY" | "PRINCIPAL"; amount: Money; base_amount: Money; days_applied: string | number; applied_daily_rate: string; }
export interface QuoteRow { schedule_id: string; capital: Money; ordinary: Money; extra: Money; mora: Money; days: number | string; comp_ted: string; mora_ted: string; }
export interface FinancialQuote { rows: QuoteRow[]; amount: Money; }
export interface Statement {
  id: string; customer_id: string; cycle_month: string; cutoff_at: string; payment_date: string; currency: string;
  principal_snapshot: Money; interest_snapshot: Money; total_snapshot: Money;
  items: { id: string; schedule_id: string; item_kind: string; due_date_snapshot?: string; calculation_days?: string | number; comp_ted_snapshot?: string; mora_ted_snapshot?: string; principal_snapshot: Money; ordinary_interest_snapshot: Money; total_snapshot: Money }[];
}
export interface Workspace { version: 1; storeId: string; customers: Customer[]; products: Product[]; sales: Sale[]; obligations: Obligation[]; payments: Payment[]; statements?: Statement[]; }
export interface SaleInput { customerId: string; date: string; purchasedAt?: string; mode: SaleMode; items: { productId: string; quantity: number }[]; downPayment: Money; installments: number; }
export interface PaymentInput { obligationId: string; date: string; amount: Money; method: Payment["method"]; reference: string; }
export interface MerchantService {
  load(storeId: string): Promise<Workspace>;
  saveCustomer(storeId: string, customer: Omit<Customer, "id">, id?: string, account?: { requestId: string; identityConfirmed: boolean }): Promise<CustomerSaveResult>;
  toggleCustomer(storeId: string, id: string): Promise<void>;
  saveProduct(storeId: string, product: ProductInput, id?: string): Promise<void>;
  toggleProduct(storeId: string, id: string): Promise<void>;
  registerSale(storeId: string, input: SaleInput): Promise<Sale>;
  registerPayment(storeId: string, input: PaymentInput): Promise<Payment>;
}
export interface CustomerIdentity {
  exists: boolean; customerId: string | null; linked: boolean;
  name: string | null; phone: string | null; email: string | null;
}
export interface CustomerSaveResult {
  id: string; credentials?: { email: string; password: string }; existingAccount?: boolean;
}
