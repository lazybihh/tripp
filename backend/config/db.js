// MongoDB connection. server.js uses this.
import mongoose from "mongoose";
import { config } from "./env.js";

export async function connectDB(uri = config.mongoUri) {
  await mongoose.connect(uri);
  console.log("Connected to MongoDB");
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
