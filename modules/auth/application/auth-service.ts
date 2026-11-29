import type { AuthService } from "../domain/auth";
import { demoAuthService } from "../infrastructure/demo-auth-service";

// Single composition point for the future HTTP/Supabase adapter.
export const authService: AuthService = demoAuthService;
