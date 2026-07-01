import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";

export const categoriesRouter = Router();
categoriesRouter.use(requireAuth);

categoriesRouter.get("/", async (req: AuthedRequest, res) => {
  const categories = await prisma.category.findMany({ where: { businessId: req.user!.businessId } });
  res.json(categories);
});

const createSchema = z.object({ name: z.string().min(1) });

categoriesRouter.post("/", async (req: AuthedRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const category = await prisma.category.create({
    data: { name: parsed.data.name, businessId: req.user!.businessId },
  });
  res.status(201).json(category);
});
