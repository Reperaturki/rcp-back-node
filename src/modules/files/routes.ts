import express, { Router } from "express";
import { isAuthenticated } from "../../middlewares/authMiddleware";
import { isAdmin } from "../../middlewares/isAdmin";
import path from "path";

const router = Router();

router.use(
  "/",
  isAuthenticated,
  isAdmin,
  express.static(path.join(__dirname, "../../../static"))
);

export default router;
