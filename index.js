import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import mapRoutes from "./src/routes/mapRoutes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Connect to MongoDB
const MONGO_URI =
  process.env.MONGO_URI || "mongodb://localhost:27017/citynav_db";

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("🍃 Connected to MongoDB Successfully"))
  .catch((err) => console.error("❌ MongoDB Connection Error:", err));

/**
 * Traffic Simulation Middleware
 * Injects a 'trafficLevel' (0.0 to 1.0) into every edge.
 * This simulates real-time congestion data for the pathfinder.
 */
app.use((req, res, next) => {
  req.injectTraffic = (edges) => {
    return edges.map((edge) => ({
      ...edge,
      // Simulate traffic: 20% chance of high congestion, otherwise clear
      trafficLevel: Math.random() > 0.8 ? Math.random() : Math.random() * 0.3,
    }));
  };
  next();
});

// Health Check Route
app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "online",
    message: "CityNav Router Backend is fully operational.",
  });
});

app.use("/api/map", mapRoutes);

// Start the server
app.listen(PORT, () => {
  console.log(`🚀 Routing Engine running on http://localhost:${PORT}`);
  console.log(`📡 Traffic simulation enabled; system ready.`);
});
