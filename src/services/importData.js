import fs from "fs";
import mongoose from "mongoose";
import dotenv from "dotenv";
import Node from "../models/Node.js";
import Edge from "../models/Edge.js";

// Load the .env file from the root folder
dotenv.config({ path: ".env" });

// Math formula to calculate distance in meters between two coordinates
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth radius in meters
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * rad) *
      Math.cos(lat2 * rad) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const importData = async () => {
  try {
    console.log("⏳ Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGO_URI);
    console.log("🍃 Connected! Wiping old map data...");

    // Clear out the database so we have a fresh start
    await Node.deleteMany({});
    await Edge.deleteMany({});

    console.log("📂 Reading mapData.json...");
    const rawData = fs.readFileSync("data/mapData.json", "utf-8");
    const parsedData = JSON.parse(rawData);

    const nodesMap = new Map();
    const nodesToInsert = [];
    const edgesToInsert = [];

    console.log("🧠 Processing Nodes and Edges...");

    // First Pass: Save all intersections (Nodes)
    parsedData.elements.forEach((element) => {
      if (element.type === "node") {
        nodesMap.set(element.id, { lat: element.lat, lon: element.lon });
        nodesToInsert.push({
          osmId: element.id.toString(),
          coordinates: {
            type: "Point",
            coordinates: [element.lon, element.lat],
          },
        });
      }
    });

    // Second Pass: Connect the intersections to form roads (Edges)
    parsedData.elements.forEach((element) => {
      if (element.type === "way" && element.nodes) {
        const name = element.tags?.name || "Unnamed Road";
        const type = element.tags?.highway || "unknown";

        for (let i = 0; i < element.nodes.length - 1; i++) {
          const sourceId = element.nodes[i];
          const targetId = element.nodes[i + 1];

          const sourceNode = nodesMap.get(sourceId);
          const targetNode = nodesMap.get(targetId);

          if (sourceNode && targetNode) {
            const distance = calculateDistance(
              sourceNode.lat,
              sourceNode.lon,
              targetNode.lat,
              targetNode.lon,
            );

            // Save the road connecting Point A to Point B
            edgesToInsert.push({
              osmId: element.id.toString(),
              name,
              source: sourceId.toString(),
              target: targetId.toString(),
              distance,
              type,
            });
          }
        }
      }
    });

    console.log(
      `💾 Inserting ${nodesToInsert.length} Nodes and ${edgesToInsert.length} Edges to Cloud...`,
    );
    await Node.insertMany(nodesToInsert);
    await Edge.insertMany(edgesToInsert);

    console.log("✅ Map Data Successfully Imported to Atlas!");
    process.exit();
  } catch (error) {
    console.error("❌ Error importing data:", error);
    process.exit(1);
  }
};

importData();
