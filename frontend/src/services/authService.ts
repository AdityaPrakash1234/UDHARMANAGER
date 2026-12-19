import { apiRequest, clearStoredToken, setStoredToken } from "@/services/api";
import type { User } from "@/types";

export interface AuthResponse {
  token: string;
  user: User;
}

export async function registerCustomer(payload: {
  full_name: string;
  mobile_number: string;
  password: string;
  confirm_password: string;
  accepted_terms: boolean;
}): Promise<AuthResponse> {
  const res = await apiRequest<AuthResponse>("/auth/customer/register", {
    method: "POST",
    auth: false,
    body: JSON.stringify(payload),
  });
  setStoredToken(res.data.token);
  return res.data;
}

export async function registerShopkeeper(payload: {
  owner_full_name: string;
  username: string;
  mobile_number: string;
  shop_name: string;
  shop_address: string;
  password: string;
  confirm_password: string;
  accepted_terms: boolean;
}): Promise<AuthResponse> {
  const res = await apiRequest<AuthResponse>("/auth/shopkeeper/register", {
    method: "POST",
    auth: false,
    body: JSON.stringify(payload),
  });
  setStoredToken(res.data.token);
  return res.data;
}

export async function loginCustomer(payload: {
  mobile_number: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await apiRequest<AuthResponse>("/auth/customer/login", {
    method: "POST",
    auth: false,
    body: JSON.stringify(payload),
  });
  setStoredToken(res.data.token);
  return res.data;
}

export async function loginShopkeeper(payload: {
  mobile_number: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await apiRequest<AuthResponse>("/auth/shopkeeper/login", {
    method: "POST",
    auth: false,
    body: JSON.stringify(payload),
  });
  setStoredToken(res.data.token);
  return res.data;
}

export async function fetchCurrentUser(): Promise<User> {
  const res = await apiRequest<{ user: User }>("/auth/me");
  return res.data.user;
}

export async function logoutUser(): Promise<void> {
  try {
    await apiRequest("/auth/logout", { method: "POST" });
  } finally {
    clearStoredToken();
  }
}

export async function changePassword(payload: {
  current_password: string;
  new_password: string;
  confirm_password: string;
}): Promise<string> {
  const res = await apiRequest<{ updated: boolean }>("/auth/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.message || "Password updated successfully.";
}
