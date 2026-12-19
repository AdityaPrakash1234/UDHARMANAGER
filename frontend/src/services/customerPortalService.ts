import { apiRequest } from "@/services/api";
import type {
  CustomerMyLedgersData,
  CustomerShopLedgerCard,
  LedgerLinkRequest,
  Transaction,
} from "@/types";

export async function getCustomerMyLedgers(): Promise<CustomerMyLedgersData> {
  const res = await apiRequest<CustomerMyLedgersData>("/customer/my-ledgers");
  return res.data;
}

export async function getCustomerSingleLedger(
  shopCustomerId: string
): Promise<{ ledger: CustomerShopLedgerCard; transactions: Transaction[] }> {
  const res = await apiRequest<{ ledger: CustomerShopLedgerCard; transactions: Transaction[] }>(
    `/customer/my-ledgers/${shopCustomerId}`
  );
  return res.data;
}

export async function createLedgerLinkRequest(mobileNumber: string): Promise<{
  created_count: number;
  requests: LedgerLinkRequest[];
  message?: string;
}> {
  const res = await apiRequest<{ created_count: number; requests: LedgerLinkRequest[] }>(
    "/ledger-link-requests",
    {
      method: "POST",
      body: JSON.stringify({ mobile_number: mobileNumber }),
    }
  );
  return { ...res.data, message: res.message };
}

export async function listCustomerLinkRequests(): Promise<LedgerLinkRequest[]> {
  const res = await apiRequest<{ requests: LedgerLinkRequest[] }>("/ledger-link-requests");
  return res.data.requests;
}
