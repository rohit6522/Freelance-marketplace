import api from "./api";

export const paymentService = {
  async mine(params) {
    const { data } = await api.get("/payments/mine", { params });
    return data; // { summary, payments, pagination }
  },
  async getRazorpayConfig() {
    const { data } = await api.get("/payments/razorpay/config");
    return data; // { success, configured, keyId }
  },
  async createRazorpayOrder(payload) {
    const { data } = await api.post("/payments/razorpay/order", payload);
    return data; // { success, keyId, orderId, amount, currency, displayPrice }
  },
};