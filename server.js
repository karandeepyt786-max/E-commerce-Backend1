// Express Main Package
import express from "express";
const app = express();

// Other Packages
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import { v2 as cloudinary } from "cloudinary";
import fsSync from "fs";
import mongoose from "mongoose";

// Config Packages
import "dotenv/config.js";

// Routes
import UserRoute from "./Routes/user.route.js";
import AdminRoute from "./Routes/admin.route.js";

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), "Public/Images/uploads/");
if (!fsSync.existsSync(uploadsDir)) {
  fsSync.mkdirSync(uploadsDir, { recursive: true });
}

// Establish single Database Connection
if (!process.env.CONNECTION_URL) {
  console.error("FATAL ERROR: CONNECTION_URL environment variable is missing!");
  process.exit(1);
}

mongoose
  .connect(process.env.CONNECTION_URL)
  .then(() => {
    console.log("✅ Successfully connected to MongoDB Atlas!");
  })
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
  });

// Cloud Services
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Middleware
const allowedOrigins = [
  "https://e-commerce-frontend1-db8c.vercel.app/",
  "https://e-commerce-backend1-4xl3.onrender.com",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps or curl) or matching allowed origins
      if (!origin || allowedOrigins.includes(origin) || origin.startsWith("http://localhost")) {
        callback(null, true);
      } else {
        callback(null, true); // Dev-friendly
      }
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Static file serving for uploaded product images
app.use(
  "/Products",
  express.static(path.join(process.cwd(), "Public/Images/uploads/"))
);

// Mount API routes
app.use("/user", UserRoute);
app.use("/Admin", AdminRoute);
app.use("/admin", AdminRoute);

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "FASCO E-Commerce API is running" });
});

const PORT = process.env.SERVER_PORT || process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
