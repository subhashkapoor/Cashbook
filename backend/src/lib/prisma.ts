import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();

// Never let passwordHash leak into an API response — use this select wherever a User is nested in another model.
export const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  isPending: true,
} as const;
