export type Money = string;
export type SaleMode = "INSTALLMENTS" | "SINGLE";
export interface Customer {
  id: string; name: string; document: string; phone: string; active: boolean;
  limit: Money; maxInstallments: number; cutDay: number; payDay: number;
  annualRate: string; annualLateRate: string; note: string;
}
export interface Product {
  id: string; code: string; name: string; type: "PRODUCT" | "SERVICE";
  category: string; unit: string; cashPrice: Money; creditPrice: Money;
  installments: boolean; single: boolean; active: boolean;
}
export interface SaleItem { productId: string; name: string; code: string; quantity: number; cashPrice: Money; creditPrice: Money; }
export interface ScheduleRow { number: number; dueDate: string; opening: Money; interest: Money; capital: Money; amount: Money; closing: Money; }
export interface Sale {
  id: string; code: string; customerId: string; date: string; mode: SaleMode;
  items: SaleItem[]; total: Money; downPayment: Money; principal: Money;
  graceInterest: Money; committed: Money; annualRate: string; annualLateRate: string;
  cutDate: string; baseDueDate: string; graceDays: number; schedule: ScheduleRow[];
}
export interface Obligation {
  id: string; saleId: string; customerId: string; number: number; dueDate: string;
  capital: Money; interest: Money; amount: Money; annualRate: string; annualLateRate: string; paid: boolean;
}
export interface Payment {
  id: string; customerId: string; obligationIds: string[]; date: string;
  amount: Money; capital: Money; interest: Money; lateInterest: Money;
  method: "CASH" | "WALLET" | "TRANSFER"; receipt: string; reference: string;
}
export interface Workspace { version: 1; storeId: string; customers: Customer[]; products: Product[]; sales: Sale[]; obligations: Obligation[]; payments: Payment[]; }
export interface SaleInput { customerId: string; date: string; mode: SaleMode; items: { productId: string; quantity: number }[]; downPayment: Money; installments: number; }
export interface PaymentInput { obligationId: string; date: string; amount: Money; method: Payment["method"]; receipt: string; reference: string; }
export interface MerchantService {
  load(storeId: string): Promise<Workspace>;
  saveCustomer(storeId: string, customer: Omit<Customer, "id">, id?: string): Promise<void>;
  toggleCustomer(storeId: string, id: string): Promise<void>;
  saveProduct(storeId: string, product: Omit<Product, "id" | "code">, id?: string): Promise<void>;
  toggleProduct(storeId: string, id: string): Promise<void>;
  registerSale(storeId: string, input: SaleInput): Promise<Sale>;
  registerPayment(storeId: string, input: PaymentInput): Promise<void>;
}
