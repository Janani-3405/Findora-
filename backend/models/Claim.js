const mongoose = require("mongoose");

const claimSchema = new mongoose.Schema(
  {
    item: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Item",
      required: true,
    },
    claimant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    itemOwner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    message: {
      type: String,
      required: [true, "Please explain why this item belongs to you"],
      trim: true,
      maxlength: [800, "Message must be under 800 characters"],
    },
    proofDetails: {
      type: String,
      trim: true,
      default: "",
      maxlength: [500, "Proof details must be under 500 characters"],
    },
    contact: {
      type: String,
      required: [true, "Contact number is required"],
      trim: true,
      maxlength: [30, "Contact number must be under 30 characters"],
    },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
    ownerNote: {
      type: String,
      trim: true,
      default: "",
      maxlength: [400, "Owner note must be under 400 characters"],
    },
  },
  {
    timestamps: true,
  }
);

claimSchema.index({ item: 1, claimant: 1 });
claimSchema.index({ itemOwner: 1, status: 1 });

const Claim = mongoose.model("Claim", claimSchema);

module.exports = Claim;
