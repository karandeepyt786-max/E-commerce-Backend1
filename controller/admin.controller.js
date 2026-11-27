import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import AdminSignUp from "../model/admin.signup.js";
import mongoose from "mongoose";
import ProductsSchema from "../model/product.model.js";
import { uploadImage } from "./Cloudinary.js";
import fs from "fs/promises";
import path from "path";

const JWT_SECRET = process.env.JWT_SECRET || "key";

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  path: "/",
});

const createAdmin = async (req, res) => {
  try {
    const { firstName, lastName, Email, Phone, Password } = req.body;

    if (!Email || !Password) {
      return res.status(400).json({ status: 400, message: "Email and Password are required" });
    }

    const isExist = await AdminSignUp.findOne({ emailAddress: Email });
    if (isExist) {
      return res.status(409).json({ status: 409, message: "Admin already exists with this email" });
    }

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(Password, salt);

    const user = await AdminSignUp.create({
      firstName: firstName || "",
      lastName: lastName || "",
      emailAddress: Email,
      phoneNumber: Number(Phone) || 0,
      password: hash,
    });

    const token = jwt.sign({ email: Email }, JWT_SECRET, { expiresIn: "7d" });
    res.cookie("Admintoken", token, getCookieOptions());

    return res.status(200).json({
      status: 200,
      message: "Admin created successfully",
      admin: user,
      Email: Email,
    });
  } catch (error) {
    console.error("CreateAdmin error:", error);
    return res.status(500).json({ status: 500, message: error.message || "Internal Server Error" });
  }
};

const signinAdmin = async (req, res) => {
  try {
    const { Email, Password } = req.body;

    if (!Email || !Password) {
      return res.status(400).json({ status: 400, message: "Email and Password are required" });
    }

    const isEmailExist = await AdminSignUp.findOne({ emailAddress: Email });
    if (!isEmailExist) {
      return res.status(401).json({ status: 401, message: "Email and Password do not match" });
    }

    const ispassword = await bcrypt.compare(Password, isEmailExist.password);
    if (!ispassword) {
      return res.status(401).json({ status: 401, message: "Email and Password do not match" });
    }

    const token = jwt.sign({ email: Email }, JWT_SECRET, { expiresIn: "7d" });
    res.cookie("Admintoken", token, getCookieOptions());

    return res.status(200).json({
      status: 200,
      message: "signin success",
      Email: Email,
      admin: {
        _id: isEmailExist._id,
        firstName: isEmailExist.firstName,
        lastName: isEmailExist.lastName,
        emailAddress: isEmailExist.emailAddress,
        phoneNumber: isEmailExist.phoneNumber,
      },
    });
  } catch (error) {
    console.error("SigninAdmin error:", error);
    return res.status(500).json({ status: 500, message: error.message || "Internal Server Error" });
  }
};

const loginoutAdmin = async (req, res) => {
  try {
    const token = req.cookies?.Admintoken;
    if (!token) {
      return res.status(401).json({ status: 401, message: "No token provided" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const userdata = await AdminSignUp.findOne({ emailAddress: decoded.email }).select("-password");

    if (userdata) {
      return res.status(200).json({ status: 200, data: userdata });
    } else {
      return res.status(401).json({ status: 401, message: "Admin account not found" });
    }
  } catch (err) {
    console.log("loginoutAdmin error: ", err.message);
    return res.status(401).json({ status: 401, message: "Invalid or expired admin token" });
  }
};

const Logout = async (req, res) => {
  res.clearCookie("Admintoken", getCookieOptions());
  return res.status(200).json({ status: 200, message: "Successfully logged out" });
};

const CreateProduct = async (req, res) => {
  try {
    const {
      BrandName,
      ProductName,
      ProductPrice,
      ProductCategory,
      CreatorAdmin,
      Size,
      ProductColors,
      ProductCode,
      ProductStock,
      ProductTags,
    } = req.body;

    if (!ProductName) {
      return res.status(400).json({ status: 400, message: "ProductName is required" });
    }

    let imagePath = "";
    if (req.file) {
      const localFilePath = path.join(process.cwd(), "Public/Images/uploads/", req.file.filename);
      try {
        const cloudinaryResult = await uploadImage(localFilePath);
        imagePath = cloudinaryResult.secure_url;
        try {
          await fs.unlink(localFilePath);
        } catch (unlinkErr) {}
      } catch (cloudErr) {
        console.warn("Cloudinary upload failed, using local file serving:", cloudErr.message);
        imagePath = req.file.filename;
      }
    }

    const parseArray = (input) => {
      if (!input) return [];
      if (Array.isArray(input)) return input.map((s) => String(s).trim()).filter(Boolean);
      return [String(input).trim()].filter(Boolean);
    };

    const updateDoc = {
      ProductCreatorEmail: CreatorAdmin || "admin@fasco.com",
      ProductBrand: BrandName || "FASCO",
      ProductName: ProductName,
      ProductPrice: Number(ProductPrice) || 0,
      ProductCategory: ProductCategory || "Clothes",
      ProductStock: Number(ProductStock) || 0,
      SizeAvailable: parseArray(Size).length > 0 ? parseArray(Size) : ["S", "M", "L", "XL"],
      ColorAvailable: parseArray(ProductColors).length > 0 ? parseArray(ProductColors) : ["black", "blue", "red"],
      Tags: parseArray(ProductTags),
      DiscountCode: Number(ProductCode) || 0,
    };

    if (imagePath) {
      updateDoc.ProductImage = imagePath;
    }

    const updatedProduct = await ProductsSchema.findOneAndUpdate(
      { ProductName: ProductName },
      updateDoc,
      { new: true, upsert: true }
    );

    return res.status(200).json({
      status: 200,
      message: "Product created/updated successfully",
      product: updatedProduct,
    });
  } catch (err) {
    console.error("Create Product Error details:", err);
    return res.status(500).json({ status: 500, error: "Server error", details: err.message });
  }
};

const GetAllProducts = async (req, res) => {
  try {
    const page = Math.max(0, Number(req.params.id) || 0);
    const limit = 9;
    const sort = req.params.sort;

    let sortOption = { _id: -1 }; // default latest
    if (sort === "low") {
      sortOption = { ProductPrice: 1 };
    } else if (sort === "high") {
      sortOption = { ProductPrice: -1 };
    } else if (sort === "popular") {
      sortOption = { ProductRating: -1 };
    } else if (sort === "sales") {
      sortOption = { ProductSale: -1 };
    }

    const products = await ProductsSchema.find()
      .sort(sortOption)
      .skip(page * limit)
      .limit(limit);

    return res.status(200).json(products);
  } catch (err) {
    console.error("GetAllProducts error: ", err);
    return res.status(500).json({ status: 500, message: "GetAllProducts error: " + err.message });
  }
};

const GetOneProduct = async (req, res) => {
  const { id } = req.params;

  try {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: "Invalid product ID" });
    }

    const product = await ProductsSchema.findById(id);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    return res.status(200).json(product);
  } catch (error) {
    console.error("GetOneProduct error:", error);
    return res.status(500).json({ error: "Failed to retrieve product" });
  }
};

const AddSales = async (req, res) => {
  try {
    const { id, Sales, SaleCategory, SalePercentage } = req.body;

    // Single product sale update
    if (id && Sales !== undefined) {
      const updated = await ProductsSchema.findByIdAndUpdate(
        id,
        { $set: { ProductSale: Number(Sales) } },
        { new: true }
      );
      return res.status(200).json({
        status: 200,
        success: true,
        message: "Product sale updated successfully",
        product: updated,
      });
    }

    // Category or All update
    const percent = Number(SalePercentage) || 0;
    const category = (SaleCategory || "").trim();

    if (category === "All" || !category) {
      await ProductsSchema.updateMany({}, { $set: { ProductSale: percent } });
    } else {
      await ProductsSchema.updateMany(
        { ProductCategory: category },
        { $set: { ProductSale: percent } }
      );
    }

    return res.status(200).json({
      status: 200,
      success: true,
      message: `Sale of ${percent}% applied to ${category || "All"} products successfully`,
    });
  } catch (err) {
    console.error("AddSales error:", err);
    return res.status(500).json({ status: 500, error: err.message });
  }
};

const SortingProduct = async (req, res) => {
  try {
    const sortBy = (req.body?.sortBy || "").toLowerCase();
    let sortQuery = { _id: -1 };

    if (sortBy.includes("high") || sortBy.includes("hight")) {
      sortQuery = { ProductPrice: -1 };
    } else if (sortBy.includes("low")) {
      sortQuery = { ProductPrice: 1 };
    } else if (sortBy.includes("sale")) {
      sortQuery = { ProductSale: -1 };
    } else if (sortBy.includes("popular")) {
      sortQuery = { ProductRating: -1 };
    }

    const products = await ProductsSchema.find().sort(sortQuery);
    return res.status(200).json(products);
  } catch (err) {
    console.error("SortingProduct error:", err);
    return res.status(500).json({ status: 500, error: err.message });
  }
};

export default {
  createAdmin,
  signinAdmin,
  loginoutAdmin,
  Logout,
  CreateProduct,
  GetAllProducts,
  GetOneProduct,
  AddSales,
  SortingProduct,
};
