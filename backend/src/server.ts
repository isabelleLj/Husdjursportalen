import express from "express";
import { db } from "./config/db";
import adRoutes from "./routes/adRoutes";
import userRoutes from "./routes/userRoutes";

const app = express();
const PORT = process.env.PORT || 3000;
import cors from "cors";


app.use(
  cors({
    origin: "http://localhost:5173",
  })
); 
app.use(express.json());
app.use("/api/users", userRoutes);
app.use("/api/ads", adRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Husdjursportalen API is running!",
  });
});



async function startServer() {
  try {
    await db.query("SELECT 1");

    console.log("Database connection established!");

    app.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Could not connect to database:", error);
    process.exit(1);
  }
}

startServer();