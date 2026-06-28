import mongoose from "mongoose";

const NodeSchema = new mongoose.Schema({
  osmId: { type: String, required: true, unique: true },
  coordinates: {
    type: { type: String, default: "Point" },
    coordinates: { type: [Number], required: true },
  },
});

NodeSchema.index({ coordinates: "2dsphere" });

export default mongoose.model("Node", NodeSchema);
