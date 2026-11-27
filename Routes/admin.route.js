import express from "express";
const AdminRouter = express.Router();
import path from "path";
import AdminController from "../controller/admin.controller.js";
import multer from "multer";

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(process.cwd(), "Public/Images/uploads/"));
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname.replace(/\s+/g, "_"));
  },
});

const upload = multer({ storage });

// Admin Auth
AdminRouter.post("/Signup", AdminController.createAdmin);
AdminRouter.post("/signup", AdminController.createAdmin);
AdminRouter.post("/Signin", AdminController.signinAdmin);
AdminRouter.post("/signin", AdminController.signinAdmin);
AdminRouter.post("/isLoginOut", AdminController.loginoutAdmin);
AdminRouter.post("/isloginout", AdminController.loginoutAdmin);
AdminRouter.post("/Logout", AdminController.Logout);
AdminRouter.post("/logout", AdminController.Logout);

// Products & Inventory
AdminRouter.post("/CreateProduct", upload.single("ProductImage"), AdminController.CreateProduct);
AdminRouter.post("/createproduct", upload.single("ProductImage"), AdminController.CreateProduct);
AdminRouter.get("/GetAllProducts/:id/:sort", AdminController.GetAllProducts);
AdminRouter.get("/GetOneProduct/:id", AdminController.GetOneProduct);
AdminRouter.post("/AddSales", AdminController.AddSales);
AdminRouter.post("/addsales", AdminController.AddSales);
AdminRouter.post("/SortingProduct", AdminController.SortingProduct);
AdminRouter.post("/sortingproduct", AdminController.SortingProduct);

export default AdminRouter;
