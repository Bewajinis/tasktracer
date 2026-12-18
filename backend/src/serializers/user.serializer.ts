import type { SerializedUser } from "../services/auth.service.js";

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  accountStatus: "active" | "deactivated";
}

export function serializeUser(user: SerializedUser): UserResponse {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    emailVerified: user.emailVerified,
    phoneVerified: user.phoneVerified,
    accountStatus: user.accountStatus,
  };
}
