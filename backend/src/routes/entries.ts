import { Router } from "express";
import { z } from "zod";
import { prisma, safeUserSelect } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import { upload } from "../lib/upload";
import { rupeesToPaise } from "../utils/money";
import { canAccessBook } from "./books";

export const entriesRouter = Router();
entriesRouter.use(requireAuth);

// List entries for a book, with optional filters.
entriesRouter.get("/books/:bookId/entries", async (req: AuthedRequest, res) => {
  const { id: userId, role, businessId } = req.user!;
  const book = await canAccessBook(userId, role, req.params.bookId, businessId);
  if (!book) return res.status(404).json({ error: "Book not found" });

  const { type, categoryId, memberId, from, to } = req.query;

  const entries = await prisma.entry.findMany({
    where: {
      bookId: book.id,
      ...(type ? { type: String(type) } : {}),
      ...(categoryId ? { categoryId: String(categoryId) } : {}),
      ...(memberId ? { createdById: String(memberId) } : {}),
      ...(from || to
        ? {
            createdAt: {
              ...(from ? { gte: new Date(String(from)) } : {}),
              ...(to ? { lte: new Date(String(to)) } : {}),
            },
          }
        : {}),
    },
    include: { category: true, createdBy: { select: safeUserSelect }, attachments: true },
    orderBy: { createdAt: "desc" },
  });

  res.json(entries);
});

const createSchema = z.object({
  type: z.enum(["CASH_IN", "CASH_OUT"]),
  amountRupees: z.number().positive(),
  note: z.string().optional(),
  paymentMode: z.string().optional(),
  categoryId: z.string().optional(),
  customFields: z.record(z.string(), z.string()).optional(),
});

entriesRouter.post("/books/:bookId/entries", async (req: AuthedRequest, res) => {
  const { id: userId, role, businessId } = req.user!;
  const book = await canAccessBook(userId, role, req.params.bookId, businessId);
  if (!book) return res.status(404).json({ error: "Book not found" });

  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { type, amountRupees, note, paymentMode, categoryId, customFields } = parsed.data;

  const entry = await prisma.entry.create({
    data: {
      bookId: book.id,
      type,
      amountPaise: rupeesToPaise(amountRupees),
      note,
      paymentMode: paymentMode ?? "Cash",
      categoryId,
      customFields: customFields ? JSON.stringify(customFields) : undefined,
      createdById: userId,
    },
    include: { category: true, createdBy: { select: safeUserSelect }, attachments: true },
  });

  await prisma.book.update({ where: { id: book.id }, data: { updatedAt: new Date() } });

  res.status(201).json(entry);
});

async function loadEntryWithAccess(req: AuthedRequest) {
  const entry = await prisma.entry.findUnique({
    where: { id: req.params.id },
    include: { book: true, category: true, createdBy: { select: safeUserSelect }, attachments: true },
  });
  if (!entry) return null;
  const { id: userId, role, businessId } = req.user!;
  const book = await canAccessBook(userId, role, entry.bookId, businessId);
  if (!book) return null;
  return entry;
}

entriesRouter.get("/entries/:id", async (req: AuthedRequest, res) => {
  const entry = await loadEntryWithAccess(req);
  if (!entry) return res.status(404).json({ error: "Entry not found" });
  res.json({ ...entry, customFields: entry.customFields ? JSON.parse(entry.customFields) : null });
});

const updateSchema = z.object({
  amountRupees: z.number().positive().optional(),
  note: z.string().optional(),
  paymentMode: z.string().optional(),
  categoryId: z.string().nullable().optional(),
  customFields: z.record(z.string(), z.string()).optional(),
});

entriesRouter.patch("/entries/:id", async (req: AuthedRequest, res) => {
  const entry = await loadEntryWithAccess(req);
  if (!entry) return res.status(404).json({ error: "Entry not found" });

  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { amountRupees, note, paymentMode, categoryId, customFields } = parsed.data;

  const updated = await prisma.entry.update({
    where: { id: entry.id },
    data: {
      ...(amountRupees !== undefined ? { amountPaise: rupeesToPaise(amountRupees) } : {}),
      ...(note !== undefined ? { note } : {}),
      ...(paymentMode !== undefined ? { paymentMode } : {}),
      ...(categoryId !== undefined ? { categoryId } : {}),
      ...(customFields !== undefined ? { customFields: JSON.stringify(customFields) } : {}),
    },
    include: { category: true, createdBy: { select: safeUserSelect }, attachments: true },
  });

  res.json(updated);
});

entriesRouter.post("/entries/:id/attachments", upload.single("file"), async (req: AuthedRequest, res) => {
  const entry = await loadEntryWithAccess(req);
  if (!entry) return res.status(404).json({ error: "Entry not found" });
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const attachment = await prisma.attachment.create({
    data: {
      entryId: entry.id,
      fileUrl: `/uploads/${req.file.filename}`,
      fileName: req.file.originalname,
      mimeType: req.file.mimetype,
    },
  });

  res.status(201).json(attachment);
});
