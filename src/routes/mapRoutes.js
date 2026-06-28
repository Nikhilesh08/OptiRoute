import express from "express";
import Node from "../models/Node.js";
import Edge from "../models/Edge.js";
import { findShortestPath } from "../services/pathfinder.js";

const router = express.Router();

// Helper to inject traffic dynamically
const injectTraffic = (edges) =>
  edges.map((edge) => ({
    ...edge.toObject(), // Convert Mongoose document to plain object
    trafficLevel: Math.random(), // Simulates 0.0 to 1.0 congestion
  }));

// GET: Fetch the network with dynamic traffic
router.get("/network", async (req, res) => {
  try {
    const nodes = await Node.find({});
    const edges = await Edge.find({});

    // Inject traffic levels before sending to frontend for visualization
    const edgesWithTraffic = injectTraffic(edges);

    res.status(200).json({
      success: true,
      data: { nodes, edges: edgesWithTraffic },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error" });
  }
});

// POST: Calculate shortest path with traffic-weighted costs
router.post("/route", async (req, res) => {
  try {
    const { startNode, endNode } = req.body;
    if (!startNode || !endNode) {
      return res.status(400).json({ success: false, message: "Missing nodes" });
    }

    const nodes = await Node.find({});
    const edges = await Edge.find({});

    // Inject traffic levels so pathfinder uses weighted costs
    const edgesWithTraffic = injectTraffic(edges);

    // Run the algorithm with weighted edges
    const result = findShortestPath(
      nodes,
      edgesWithTraffic,
      startNode,
      endNode,
    );

    res.status(200).json({
      success: true,
      route: result.path,
      visitedOrder: result.visitedOrder,
      distanceMeters: result.totalDistance,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
