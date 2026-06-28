import mongoose from "mongoose";

const EdgeSchema = new mongoose.Schema({
  osmId: { type: String, required: true },
  name: { type: String, default: "Unnamed Road" },
  source: { type: String, required: true },
  target: { type: String, required: true },
  distance: { type: Number, required: true },
  type: { type: String },
});

export default mongoose.model("Edge", EdgeSchema);
