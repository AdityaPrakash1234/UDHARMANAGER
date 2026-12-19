export type UserRole = "SHOPKEEPER" | "CUSTOMER";
export type CustomerStatus = "ACTIVE" | "INACTIVE";
export type TransactionType = "UDHAR" | "PAYMENT";
export type PaymentMethod = "CASH" | "UPI";
export type LinkRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface Shop {
  id: string;
  owner_user_id: string;
  shop_name: string;
  owner_name: string;
  mobile_number: string;
  address: string;
  created_at: string;
  created_at_ist?: string;
}

export interface User {
  id: string;
  full_name: string;
  username: string | null;
  mobile_number: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  created_at_ist?: string;
  shop?: Shop;
}

export interface ShopCustomer {
  id: string;
  shop_id: string;
  linked_user_id: string | null;
  is_linked: boolean;
  customer_name: string;
  mobile_number: string;
  normalized_mobile_number: string;
  address: string | null;
  identification_details: string | null;
  status: CustomerStatus;
  total_udhar: string;
  total_payments: string;
  net_balance: string;
  outstanding: string;
  advance: string;
  created_at: string;
  created_at_ist?: string;
  updated_at: string;
}

export interface TransactionAuditLog {
  id: string;
  transaction_id: string;
  action: "EDIT" | "DELETE";
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  reason: string;
  performed_by: string;
  performed_by_name: string | null;
  created_at: string;
  created_at_ist?: string;
}

export interface Transaction {
  id: string;
  shop_customer_id: string;
  transaction_type: TransactionType;
  amount: string;
  payment_method: PaymentMethod | null;
  description: string | null;
  transaction_date: string;
  created_at: string;
  created_at_ist?: string;
  created_by: string;
  is_deleted: boolean;
  deleted_at: string | null;
  deleted_at_ist?: string | null;
  customer_name?: string;
  customer_mobile_number?: string;
  customer_status?: CustomerStatus;
  shop_id?: string;
  shop_name?: string;
  audit_logs?: TransactionAuditLog[];
}

export interface PendingFollowup {
  id: string;
  customer_name: string;
  mobile_number: string;
  status: CustomerStatus;
  outstanding: string;
  total_udhar: string;
  total_payments: string;
}

export interface ShopDashboardData {
  shop: Shop;
  summary: {
    total_outstanding: string;
    total_advance: string;
    total_customers: number;
    total_customer_records: number;
    todays_udhar: string;
    todays_collection: string;
    today_date: string;
  };
  recent_transactions: Transaction[];
  pending_followups: PendingFollowup[];
  pending_link_requests_count: number;
  unread_notifications_count: number;
}

export interface CustomerShopLedgerCard {
  shop_customer_id: string;
  shop_id: string;
  shop_name: string;
  owner_name: string;
  shop_mobile_number: string;
  shop_address: string;
  customer_name: string;
  status: CustomerStatus;
  total_udhar: string;
  total_payments: string;
  net_balance: string;
  outstanding: string;
  advance: string;
}

export interface CustomerMyLedgersData {
  summary: {
    combined_outstanding: string;
    combined_advance: string;
    linked_shops_count: number;
  };
  shops: CustomerShopLedgerCard[];
  recent_activity: Transaction[];
  unread_notifications_count: number;
}

export interface LedgerLinkRequest {
  id: string;
  shop_customer_id: string;
  customer_user_id: string;
  status: LinkRequestStatus;
  requested_at: string;
  requested_at_ist?: string;
  reviewed_at: string | null;
  reviewed_at_ist?: string | null;
  shop_id: string | null;
  shop_name: string | null;
  shop_mobile_number: string | null;
  shop_customer_name: string | null;
  shop_customer_mobile: string | null;
  customer_account_name: string | null;
  customer_account_mobile: string | null;
}

export interface AppNotification {
  id: string;
  recipient_user_id: string;
  shop_id: string;
  shop_name: string | null;
  transaction_id: string | null;
  transaction_type: TransactionType | null;
  amount: string | null;
  transaction_date: string | null;
  notification_type: string;
  title: string;
  message: string;
  event_description: string;
  is_read: boolean;
  created_at: string;
  created_at_ist?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
  unread_count?: number;
}
