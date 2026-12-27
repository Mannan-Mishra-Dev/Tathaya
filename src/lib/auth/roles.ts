export const ROLES = ["anonymous", "registered", "admin"] as const;

export type Role = (typeof ROLES)[number];

const ROLE_RANK: Record<Role, number> = {
  anonymous: 0,
  registered: 1,
  admin: 2,
};

export function roleSatisfies(actual: Role, required: Role): boolean {
  return ROLE_RANK[actual] >= ROLE_RANK[required];
}

export function roleFromUser(user: { role: "registered" | "admin" } | null | undefined): Role {
  if (!user) return "anonymous";
  return user.role;
}
