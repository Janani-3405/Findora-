const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const { adminMiddleware } = require("../middleware/authMiddleware");

const {
  createItem,
  getPublicStats,
  getAllItems,
  getMyItems,
  getItemById,
  getItemMatches,
  updateItem,
  deleteItem,
  getAdminDashboard,
} = require("../controllers/itemController");

const {
  getComments,
  addComment,
  deleteComment,
} = require("../controllers/commentController");

// Public routes (static paths BEFORE /:id)
router.get("/", getAllItems);
router.get("/stats", getPublicStats);

// Protected routes
router.get("/my-items", authMiddleware, getMyItems);
router.get(
  "/admin/dashboard",
  authMiddleware,
  adminMiddleware,
  getAdminDashboard
);
router.post("/", authMiddleware, createItem);

// Item details, smart matches & comments
router.get("/:id/matches", getItemMatches);
router.get("/:id/comments", getComments);
router.post("/:id/comments", authMiddleware, addComment);
router.delete("/:id/comments/:commentId", authMiddleware, deleteComment);
router.get("/:id", getItemById);

// Owner or Admin
router.put("/:id", authMiddleware, updateItem);
router.delete("/:id", authMiddleware, deleteItem);

module.exports = router;
