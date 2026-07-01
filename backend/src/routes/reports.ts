import { Router } from "express";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import { paiseToRupees } from "../utils/money";
import { canAccessBook } from "./books";

export const reportsRouter = Router();
reportsRouter.use(requireAuth);

reportsRouter.get("/books/:bookId/summary", async (req: AuthedRequest, res) => {
  const { id: userId, role, businessId } = req.user!;
  const book = await canAccessBook(userId, role, req.params.bookId, businessId);
  if (!book) return res.status(404).json({ error: "Book not found" });

  const agg = await prisma.entry.groupBy({
    by: ["type"],
    where: { bookId: book.id },
    _sum: { amountPaise: true },
    _count: true,
  });

  const cashIn = agg.find((a) => a.type === "CASH_IN")?._sum.amountPaise ?? 0;
  const cashOut = agg.find((a) => a.type === "CASH_OUT")?._sum.amountPaise ?? 0;
  const entryCount = agg.reduce((sum, a) => sum + a._count, 0);

  res.json({
    netBalanceRupees: paiseToRupees(cashIn - cashOut),
    totalInRupees: paiseToRupees(cashIn),
    totalOutRupees: paiseToRupees(cashOut),
    entryCount,
  });
});

reportsRouter.get("/books/:bookId/ledger.csv", async (req: AuthedRequest, res) => {
  const { id: userId, role, businessId } = req.user!;
  const book = await canAccessBook(userId, role, req.params.bookId, businessId);
  if (!book) return res.status(404).json({ error: "Book not found" });

  const entries = await prisma.entry.findMany({
    where: { bookId: book.id },
    include: { category: true, createdBy: true },
    orderBy: { createdAt: "asc" },
  });

  const header = "Date,Type,Amount (INR),Payment Mode,Category,Note,Entry By\n";
  const rows = entries
    .map((e) =>
      [
        e.createdAt.toISOString(),
        e.type,
        paiseToRupees(e.amountPaise).toFixed(2),
        e.paymentMode,
        e.category?.name ?? "",
        (e.note ?? "").replace(/,/g, ";"),
        e.createdBy.name,
      ].join(",")
    )
    .join("\n");

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename=${book.name.replace(/\s+/g, "_")}-ledger.csv`);
  res.send(header + rows);
});
