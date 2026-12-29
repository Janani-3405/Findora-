const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const {
  createClaim,
  getMyClaims,
  getIncomingClaims,
  respondToClaim,
  deleteClaim,
} = require("../controllers/claimController");

router.post("/", authMiddleware, createClaim);
router.get("/my", authMiddleware, getMyClaims);
router.get("/incoming", authMiddleware, getIncomingClaims);
router.put("/:id/respond", authMiddleware, respondToClaim);
router.delete("/:id", authMiddleware, deleteClaim);

module.exports = router;
