import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth, requireBusinessAdmin } from "../middleware/auth";

export const teamRouter = Router();
teamRouter.use(requireAuth);

// Full business team: active members + pending invitations, each with their book count.
teamRouter.get("/", async (req: AuthedRequest, res) => {
  const { businessId } = req.user!;
  const [users, invitations] = await Promise.all([
    prisma.user.findMany({
      where: { businessId },
      include: { _count: { select: { bookMemberships: true } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.invitation.findMany({ where: { businessId } }),
  ]);
  const invitationByUserId = new Map(invitations.map((inv) => [inv.userId, inv]));

  res.json(
    users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      isPending: u.isPending,
      bookCount: u._count.bookMemberships,
      invitationId: invitationByUserId.get(u.id)?.id ?? null,
    }))
  );
});

const inviteSchema = z
  .object({
    name: z.string().min(1),
    email: z.string().email().optional(),
    phone: z.string().min(6).optional(),
    role: z.enum(["ADMIN", "EMPLOYEE"]).default("EMPLOYEE"),
  })
  .refine((data) => data.email || data.phone, { message: "Provide an email or phone number" });

teamRouter.post("/invite", requireBusinessAdmin, async (req: AuthedRequest, res) => {
  const parsed = inviteSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { name, email, phone, role } = parsed.data;
  const { businessId } = req.user!;

  if (email) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return res.status(409).json({ error: "This email is already on your team" });
  }
  if (phone) {
    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) return res.status(409).json({ error: "This phone number is already on your team" });
  }

  const user = await prisma.user.create({
    data: { name, email, phone, role, businessId, isPending: true },
  });

  const invitation = await prisma.invitation.create({
    data: { businessId, userId: user.id },
  });

  res.status(201).json({ user, invitation });
});

teamRouter.post("/invitations/:id/resend", requireBusinessAdmin, async (req: AuthedRequest, res) => {
  const invitation = await prisma.invitation.findUnique({ where: { id: req.params.id } });
  if (!invitation || invitation.businessId !== req.user!.businessId) {
    return res.status(404).json({ error: "Invitation not found" });
  }
  const updated = await prisma.invitation.update({
    where: { id: invitation.id },
    data: { resentAt: new Date() },
  });
  res.json(updated);
});
