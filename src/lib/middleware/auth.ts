import { roleFromUser, roleSatisfies, type Role } from "@/lib/auth/roles";
import { getRequiredRole } from "./route-registry";

export interface AuthContext {
  role: Role;
  userId?: string;
}

export interface AuthDecision {
  allowed: boolean;
  required: Role;
  actual: Role;
  redirectTo?: string;
}

export function evaluateAccess(pathname: string, context: AuthContext): AuthDecision {
  const required = getRequiredRole(pathname);

  if (!required) {
    return {
      allowed: false,
      required: "admin",
      actual: context.role,
      redirectTo: "/",
    };
  }

  const allowed = roleSatisfies(context.role, required);

  if (!allowed) {
    const redirectTo = required === "admin" ? "/auth?next=/admin" : "/auth?next=" + encodeURIComponent(pathname);
    return { allowed: false, required, actual: context.role, redirectTo };
  }

  return { allowed: true, required, actual: context.role };
}

export function anonymousContext(): AuthContext {
  return { role: "anonymous" };
}

export function contextFromSession(user: { id: string; role: "registered" | "admin" } | null): AuthContext {
  if (!user) return anonymousContext();
  return { role: roleFromUser(user), userId: user.id };
}
