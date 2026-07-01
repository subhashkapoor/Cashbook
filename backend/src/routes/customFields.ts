import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth, requireBusinessAdmin } from "../middleware/auth";

export const customFieldsRouter = Router();
customFieldsRouter.use(requireAuth);

// Business-configurable extra fields entries can carry, e.g. "Vehicle Number", "Site Name".
customFieldsRouter.get("/", async (req: AuthedRequest, res) => {
  const defs = await prisma.customFieldDefinition.findMany({ where: { businessId: req.user!.businessId } });
  res.json(defs);
});

const createSchema = z.object({ label: z.string().min(1) });

customFieldsRouter.post("/", requireBusinessAdmin, async (req: AuthedRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const def = await prisma.customFieldDefinition.create({
    data: { label: parsed.data.label, businessId: req.user!.businessId },
  });
  res.status(201).json(def);
});
