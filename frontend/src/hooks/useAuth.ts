"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clearStoredToken, getStoredToken } from "@/services/api";
import { fetchCurrentUser, logoutUser } from "@/services/authService";
import type { User, UserRole } from "@/types";

export function useAuth(requiredRole?: UserRole) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      if (requiredRole === "SHOPKEEPER") router.replace("/shopkeeper/login");
      else if (requiredRole === "CUSTOMER") router.replace("/customer/login");
      return;
    }

    try {
      const me = await fetchCurrentUser();
      if (requiredRole && me.role !== requiredRole) {
        if (me.role === "SHOPKEEPER") router.replace("/shopkeeper/dashboard");
        else router.replace("/customer/dashboard");
        return;
      }
      setUser(me);
    } catch {
      clearStoredToken();
      if (requiredRole === "SHOPKEEPER") router.replace("/shopkeeper/login");
      else if (requiredRole === "CUSTOMER") router.replace("/customer/login");
    } finally {
      setLoading(false);
    }
  }, [requiredRole, router]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const signOut = useCallback(async () => {
    const role = user?.role;
    await logoutUser();
    setUser(null);
    router.replace(role === "SHOPKEEPER" ? "/shopkeeper/login" : "/customer/login");
  }, [router, user?.role]);

  return { user, setUser, loading, reloadUser: loadUser, signOut };
}
