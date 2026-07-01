import "dotenv/config";
import "express-async-errors";
import cors from "cors";
import express from "express";
import { authRouter } from "./routes/auth";
import { booksRouter } from "./routes/books";
import { teamRouter } from "./routes/team";
import { categoriesRouter } from "./routes/categories";
import { customFieldsRouter } from "./routes/customFields";
import { entriesRouter } from "./routes/entries";
import { reportsRouter } from "./routes/reports";
import { UPLOAD_DIR } from "./lib/upload";

const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(UPLOAD_DIR));

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use("/auth", authRouter);
app.use("/books", booksRouter);
app.use("/team", teamRouter);
app.use("/categories", categoriesRouter);
app.use("/custom-fields", customFieldsRouter);
app.use("/", entriesRouter);
app.use("/reports", reportsRouter);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

const port = process.env.PORT ? Number(process.env.PORT) : 4000;
app.listen(port, () => console.log(`Cashbook backend listening on http://localhost:${port}`));
