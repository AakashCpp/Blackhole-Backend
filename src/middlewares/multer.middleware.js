import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import multer from "multer";
import dotenv from "dotenv";

dotenv.config();

// 1. Cloudinary Configuration
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// 2. Storage Setup
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "cybersentinelx_avatars", // Cloudinary mein is naam ka folder ban jayega
    allowed_formats: ["jpg", "jpeg", "png", "webp"], // Sirf ye formats allow honge
    // Optional: Image ko automatically resize/compress karne ke liye
    transformation: [{ width: 500, height: 500, crop: "limit" }],
  },
});

// 3. Initialize Multer
export const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 5MB limit taaki server overload na ho
});
