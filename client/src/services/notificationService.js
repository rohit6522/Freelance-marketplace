import api from "./api";

export const notificationService = {
  async list() {
    const { data } = await api.get("/notifications");
    return data; // { success: true, notifications, unreadCount }
  },
  async markAsRead(id) {
    const { data } = await api.patch(`/notifications/${id}/read`);
    return data.notification;
  },
  async markAllAsRead() {
    const { data } = await api.patch("/notifications/read-all");
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/notifications/${id}`);
    return data;
  },
};
