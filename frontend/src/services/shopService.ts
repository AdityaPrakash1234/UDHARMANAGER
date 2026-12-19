import { apiRequest } from "@/services/api";
import type {
  CustomerStatus,
  LedgerLinkRequest,
  PaginationMeta,
  PaymentMethod,
  Shop,
  ShopCustomer,
  ShopDashboardData,
  Transaction,
  TransactionType,
} from "@/types";

export async function getShopDashboard(): Promise<ShopDashboardData> {
  const res = await apiRequest<ShopDashboardData>("/shop/dashboard");
  return res.data;
}

export async function getShopProfile(): Promise<Shop> {
  const res = await apiRequest<{ shop: Shop }>("/shop/profile");
  return res.data.shop;
}

export async function updateShopProfile(payload: {
  shop_name?: string;
  owner_name?: string;
  mobile_number?: string;
  address?: string;
}): Promise<Shop> {
  const res = await apiRequest<{ shop: Shop }>("/shop/profile", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res.data.shop;
}

export async function listShopCustomers(params?: {
  search?: string;
  status?: CustomerStatus | "";
  page?: number;
  limit?: number;
}): Promise<{ customers: ShopCustomer[]; meta: PaginationMeta }> {
  const qs = new URLSearchParams();
  if (params?.search) qs.set("search", params.search);
  if (params?.status) qs.set("status", params.status);
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const query = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiRequest<{ customers: ShopCustomer[] }>(`/customers${query}`);
  return {
    customers: res.data.customers,
    meta: (res.meta as unknown as PaginationMeta) || { page: 1, limit: 20, total: 0, total_pages: 1 },
  };
}

export async function createCustomer(payload: {
  customer_name: string;
  mobile_number: string;
  address?: string;
  identification_details?: string;
}): Promise<ShopCustomer> {
  const res = await apiRequest<{ customer: ShopCustomer }>("/customers", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.data.customer;
}

export async function updateCustomer(
  customerId: string,
  payload: {
    customer_name?: string;
    mobile_number?: string;
    address?: string;
    identification_details?: string;
  }
): Promise<ShopCustomer> {
  const res = await apiRequest<{ customer: ShopCustomer }>(`/customers/${customerId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return res.data.customer;
}

export async function updateCustomerStatus(
  customerId: string,
  status: CustomerStatus
): Promise<ShopCustomer> {
  const res = await apiRequest<{ customer: ShopCustomer }>(`/customers/${customerId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return res.data.customer;
}

export async function getCustomerLedger(
  customerId: string,
  includeDeleted = false
): Promise<{ customer: ShopCustomer; transactions: Transaction[] }> {
  const res = await apiRequest<{ customer: ShopCustomer; transactions: Transaction[] }>(
    `/customers/${customerId}/ledger?include_deleted=${includeDeleted ? "true" : "false"}`
  );
  return res.data;
}

export async function createTransaction(payload: {
  shop_customer_id: string;
  transaction_type: TransactionType;
  amount: string;
  payment_method?: PaymentMethod;
  description?: string;
  transaction_date?: string;
}): Promise<{ transaction: Transaction; balances: Record<string, string> }> {
  const res = await apiRequest<{ transaction: Transaction; balances: Record<string, string> }>(
    "/transactions",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}

export async function listTransactions(params?: {
  shop_customer_id?: string;
  transaction_type?: TransactionType | "";
  include_deleted?: boolean;
  page?: number;
  limit?: number;
}): Promise<{ transactions: Transaction[]; meta: PaginationMeta }> {
  const qs = new URLSearchParams();
  if (params?.shop_customer_id) qs.set("shop_customer_id", params.shop_customer_id);
  if (params?.transaction_type) qs.set("transaction_type", params.transaction_type);
  if (params?.include_deleted) qs.set("include_deleted", "true");
  if (params?.page) qs.set("page", String(params.page));
  if (params?.limit) qs.set("limit", String(params.limit));
  const query = qs.toString() ? `?${qs.toString()}` : "";
  const res = await apiRequest<{ transactions: Transaction[] }>(`/transactions${query}`);
  return {
    transactions: res.data.transactions,
    meta: (res.meta as unknown as PaginationMeta) || { page: 1, limit: 20, total: 0, total_pages: 1 },
  };
}

export async function editTransaction(
  transactionId: string,
  payload: {
    transaction_type?: TransactionType;
    amount?: string;
    payment_method?: PaymentMethod;
    description?: string;
    transaction_date?: string;
    reason: string;
  }
): Promise<{ transaction: Transaction; balances: Record<string, string> }> {
  const res = await apiRequest<{ transaction: Transaction; balances: Record<string, string> }>(
    `/transactions/${transactionId}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}

export async function softDeleteTransaction(
  transactionId: string,
  reason: string
): Promise<{ transaction: Transaction; balances: Record<string, string> }> {
  const res = await apiRequest<{ transaction: Transaction; balances: Record<string, string> }>(
    `/transactions/${transactionId}`,
    {
      method: "DELETE",
      body: JSON.stringify({ reason }),
    }
  );
  return res.data;
}

export async function listShopLinkRequests(status?: string): Promise<LedgerLinkRequest[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const res = await apiRequest<{ requests: LedgerLinkRequest[] }>(`/shop/link-requests${query}`);
  return res.data.requests;
}

export async function reviewLinkRequest(
  requestId: string,
  action: "APPROVE" | "REJECT"
): Promise<LedgerLinkRequest> {
  const res = await apiRequest<{ request: LedgerLinkRequest }>(`/shop/link-requests/${requestId}`, {
    method: "PATCH",
    body: JSON.stringify({ action }),
  });
  return res.data.request;
}
