import cors from "cors";
import express from "express";
import catalogRoutes from "./routes/catalogRoutes.js";
import rentalRoutes from "./routes/rentalRoutes.js";

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api", catalogRoutes);
app.use("/api", rentalRoutes);

app.listen(PORT, () => {
  console.log(`B&H Rental server running on http://localhost:${PORT}`);
});
