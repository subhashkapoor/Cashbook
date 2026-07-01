import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

export type BusinessRole = "PRIMARY_ADMIN" | "ADMIN" | "EMPLOYEE";

export interface AuthedRequest extends Request {
  user?: { id: string; businessId: string; role: BusinessRole };
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing bearer token" });
  }
  const token = header.slice("Bearer ".length);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET as string) as AuthedRequest["user"];
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

// Business-level admin: PRIMARY_ADMIN or ADMIN can manage team, books, categories, etc.
export function requireBusinessAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== "PRIMARY_ADMIN" && req.user?.role !== "ADMIN") {
    return res.status(403).json({ error: "Admin only" });
  }
  next();
}
