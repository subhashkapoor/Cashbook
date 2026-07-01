import { Router } from "express";
import { z } from "zod";
import { prisma, safeUserSelect } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import { paiseToRupees } from "../utils/money";

export const booksRouter = Router();
booksRouter.use(requireAuth);

function isBusinessAdmin(role: string) {
  return role === "PRIMARY_ADMIN" || role === "ADMIN";
}

async function getNetBalanceRupees(bookId: string) {
  const agg = await prisma.entry.groupBy({ by: ["type"], where: { bookId }, _sum: { amountPaise: true } });
  const cashIn = agg.find((a) => a.type === "CASH_IN")?._sum.amountPaise ?? 0;
  const cashOut = agg.find((a) => a.type === "CASH_OUT")?._sum.amountPaise ?? 0;
  return paiseToRupees(cashIn - cashOut);
}

function serializeBook(book: {
  id: string;
  name: string;
  updatedAt: Date;
  members: { role: string; user: { id: string; name: string } }[];
}) {
  return {
    id: book.id,
    name: book.name,
    memberCount: book.members.length,
    members: book.members.map((m) => ({ id: m.user.id, name: m.user.name, role: m.role })),
    updatedAt: book.updatedAt,
  };
}

// List books: business admins see every book; employees only see books they're a member of.
booksRouter.get("/", async (req: AuthedRequest, res) => {
  const { businessId, id, role } = req.user!;

  const books = await prisma.book.findMany({
    where: isBusinessAdmin(role)
      ? { businessId }
      : { businessId, members: { some: { userId: id } } },
    include: { members: { include: { user: { select: safeUserSelect } } } },
    orderBy: { updatedAt: "desc" },
  });

  const withBalances = await Promise.all(
    books.map(async (book) => ({
      ...serializeBook(book),
      netBalanceRupees: await getNetBalanceRupees(book.id),
    }))
  );

  res.json(withBalances);
});

const createSchema = z.object({ name: z.string().min(1) });

booksRouter.post("/", async (req: AuthedRequest, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { businessId, id } = req.user!;

  const book = await prisma.book.create({
    data: {
      name: parsed.data.name,
      businessId,
      createdById: id,
      members: { create: { userId: id, role: "ADMIN" } },
    },
    include: { members: { include: { user: { select: safeUserSelect } } } },
  });

  res.status(201).json(book);
});

async function canAccessBook(userId: string, role: string, bookId: string, businessId: string) {
  const book = await prisma.book.findUnique({ where: { id: bookId } });
  if (!book || book.businessId !== businessId) return null;
  if (isBusinessAdmin(role)) return book;
  const membership = await prisma.bookMember.findUnique({ where: { bookId_userId: { bookId, userId } } });
  return membership ? book : null;
}

booksRouter.get("/:id", async (req: AuthedRequest, res) => {
  const { id: userId, role, businessId } = req.user!;
  const book = await canAccessBook(userId, role, req.params.id, businessId);
  if (!book) return res.status(404).json({ error: "Book not found" });

  const full = await prisma.book.findUnique({
    where: { id: book.id },
    include: { members: { include: { user: { select: safeUserSelect } } } },
  });
  if (!full) return res.status(404).json({ error: "Book not found" });

  res.json({ ...serializeBook(full), netBalanceRupees: await getNetBalanceRupees(full.id) });
});

const renameSchema = z.object({ name: z.string().min(1) });

booksRouter.patch("/:id", async (req: AuthedRequest, res) => {
  const parsed = renameSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { id: userId, role, businessId } = req.user!;
  const book = await canAccessBook(userId, role, req.params.id, businessId);
  if (!book) return res.status(404).json({ error: "Book not found" });

  const updated = await prisma.book.update({ where: { id: book.id }, data: { name: parsed.data.name } });
  res.json(updated);
});

// --- Book members ---

const addMemberSchema = z.object({ userId: z.string(), role: z.enum(["ADMIN", "EMPLOYEE"]).optional() });

booksRouter.post("/:id/members", async (req: AuthedRequest, res) => {
  const parsed = addMemberSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { id: userId, role, businessId } = req.user!;
  const book = await canAccessBook(userId, role, req.params.id, businessId);
  if (!book) return res.status(404).json({ error: "Book not found" });

  const targetUser = await prisma.user.findUnique({ where: { id: parsed.data.userId } });
  if (!targetUser || targetUser.businessId !== businessId) {
    return res.status(404).json({ error: "User not found in this business" });
  }

  const member = await prisma.bookMember.upsert({
    where: { bookId_userId: { bookId: book.id, userId: targetUser.id } },
    update: { role: parsed.data.role ?? "EMPLOYEE" },
    create: { bookId: book.id, userId: targetUser.id, role: parsed.data.role ?? "EMPLOYEE" },
    include: { user: { select: safeUserSelect } },
  });

  res.status(201).json(member);
});

booksRouter.delete("/:id/members/:userId", async (req: AuthedRequest, res) => {
  const { id: userId, role, businessId } = req.user!;
  const book = await canAccessBook(userId, role, req.params.id, businessId);
  if (!book) return res.status(404).json({ error: "Book not found" });

  await prisma.bookMember.delete({
    where: { bookId_userId: { bookId: book.id, userId: req.params.userId } },
  });
  res.status(204).send();
});

export { canAccessBook, isBusinessAdmin };
