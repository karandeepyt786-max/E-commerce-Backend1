import express from "express";
const userRouter = express.Router();
import userController from "../controller/user.controller.js";

userRouter.post("/signup", userController.createUser);
userRouter.post("/signin", userController.signinUser);
userRouter.post("/isLoginOut", userController.loginout);
userRouter.post("/isloginout", userController.loginout);
userRouter.post("/logout", userController.Logout);

userRouter.patch("/Cart", userController.Cart);
userRouter.post("/Cart", userController.Cart);
userRouter.post("/CartGetter", userController.CartGetter);
userRouter.get("/CartGetter", userController.CartGetter);
userRouter.delete("/CartDelete", userController.CartDelete);
userRouter.post("/CartDelete", userController.CartDelete);

userRouter.post("/Order", userController.Order);
userRouter.post("/OrderGetter", userController.OrderGetter);
userRouter.get("/OrderGetter", userController.OrderGetter);
userRouter.post("/OrderDelete", userController.OrderDelete);
userRouter.delete("/OrderDelete", userController.OrderDelete);

// Password recovery routes
userRouter.post("/forgotPassword", userController.forgotPassword);
userRouter.post("/verifyCode", userController.verifyCode);
userRouter.post("/resetPassword", userController.resetPassword);

export default userRouter;
