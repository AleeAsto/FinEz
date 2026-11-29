import type { AuthService } from "../domain/auth";
import { apiRequest, registrationAttempt } from "@/lib/api-client";

const attempt = registrationAttempt();
export const authService: AuthService = {
  login: (input) => apiRequest("/api/auth/login", "POST", input),
  register: (input) => apiRequest("/api/auth/register", "POST", { ...input, requestId: attempt(input) }),
  restoreSession: () => apiRequest("/api/auth/session"),
  logout: () => apiRequest("/api/auth/logout", "POST"),
  requestPasswordReset: (email) => apiRequest("/api/auth/reset", "POST", { email }),
};
