import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";
import fs from "fs";

dotenv.config();

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;
const host = process.env.CLOUDINARY_HOST; // optional

const isConfigured = Boolean(cloudName && apiKey && apiSecret);

if (isConfigured) {
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    ...(host ? { host } : {}),
  });
}

const removeTempFile = (localFilePath) => {
  if (!localFilePath) return;
  try {
    if (fs.existsSync(localFilePath)) fs.unlinkSync(localFilePath);
  } catch (error) {
    console.error("Could not remove temporary upload file:", error?.message);
  }
};

export async function uploadOnCloudinary(localFilePath, folder = "Uploads") {
  if (!isConfigured || !localFilePath) return null;

  try {
    const response = await cloudinary.uploader.upload(localFilePath, {
      resource_type: "auto",
      folder,
    });
    removeTempFile(localFilePath);
    return {
      public_id: response.public_id,
      url: response.secure_url,
    };
  } catch (error) {
    console.error("Cloudinary Upload Error:", error?.message);
    removeTempFile(localFilePath);
    return null;
  }
}

export async function deleteOnCloudinary(publicId) {
  if (!isConfigured || !publicId) return false;

  try {
    const response = await cloudinary.uploader.destroy(publicId);
    return response.result === "ok";
  } catch (error) {
    console.error("Error deleting Cloudinary resource:", error?.message);
    return false;
  }
}
