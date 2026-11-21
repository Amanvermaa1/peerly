import mongoose from "mongoose";

let isDbConnected = false;

const connectDB = async (uri) => {
  if (!uri) {
    console.error("MONGODB_URI is not configured");
    return false;
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    isDbConnected = true;
    console.log("MongoDB connected");
  } catch (error) {
    isDbConnected = false;
    console.error("MongoDB connection failed:", error.message);
    return false;
  }

  mongoose.connection.on("disconnected", () => {
    isDbConnected = false;
    console.warn("MongoDB disconnected");
  });

  mongoose.connection.on("reconnected", () => {
    isDbConnected = true;
    console.log("MongoDB reconnected");
  });

  return true;
};

export const getDbStatus = () =>
  isDbConnected && mongoose.connection.readyState === 1;

export default connectDB;
