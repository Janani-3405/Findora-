const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  getSavedItems,
  toggleSavedItem,
} = require("../controllers/authController");

router.post("/register", registerUser);
router.post("/login", loginUser);

// Protected profile & saved item routes
router.get("/me", authMiddleware, getMe);
router.put("/me", authMiddleware, updateProfile);
router.get("/saved", authMiddleware, getSavedItems);
router.post("/saved/:itemId", authMiddleware, toggleSavedItem);

module.exports = router;
