import { apiRequest } from "./api";

export const authService = {
  me: () => apiRequest("/auth/me"),
  login: (credentials) => apiRequest("/auth/login", { method: "POST", body: credentials }),
  register: (data) => apiRequest("/auth/register", { method: "POST", body: data }),
  logout: () => apiRequest("/auth/logout", { method: "POST" }),
  updateProfile: (data) => apiRequest("/auth/profile", { method: "PATCH", body: data }),
  googleLogin: (credential) => apiRequest("/auth/google", { method: "POST", body: { credential } }),
  forgotPassword: (email) => apiRequest("/auth/forgot-password", { method: "POST", body: { email } }),
  resetPassword: (token, password) =>
    apiRequest("/auth/reset-password", { method: "POST", body: { token, password } }),
  sendMagicLogin: (email) => apiRequest("/auth/magic-login", { method: "POST", body: { email } }),
  confirmMagicLogin: (token) => apiRequest(`/auth/magic-login-confirm?token=${token}`, { method: "GET" }),
  sendOtp: (email) => apiRequest("/auth/send-otp", { method: "POST", body: { email } }),
  verifyOtp: (email, code) => apiRequest("/auth/verify-otp", { method: "POST", body: { email, code } }),
};
