import { apiRequest } from "@/services/api";
import type { AppNotification, PaginationMeta } from "@/types";

export async function listNotifications(page = 1, limit = 20): Promise<{
  notifications: AppNotification[];
  meta: PaginationMeta;
}> {
  const res = await apiRequest<{ notifications: AppNotification[] }>(
    `/notifications?page=${page}&limit=${limit}`
  );
  return {
    notifications: res.data.notifications,
    meta: (res.meta as unknown as PaginationMeta) || {
      page: 1,
      limit: 20,
      total: 0,
      total_pages: 1,
      unread_count: 0,
    },
  };
}

export async function markNotificationRead(notificationId: string): Promise<AppNotification> {
  const res = await apiRequest<{ notification: AppNotification }>(
    `/notifications/${notificationId}/read`,
    { method: "PATCH" }
  );
  return res.data.notification;
}

export async function markAllNotificationsRead(): Promise<number> {
  const res = await apiRequest<{ marked_count: number }>("/notifications/read-all", {
    method: "PATCH",
  });
  return res.data.marked_count;
}
