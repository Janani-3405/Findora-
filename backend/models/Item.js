const mongoose = require("mongoose");

const itemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Item name is required"],
      trim: true,
      maxlength: [100, "Item name must be under 100 characters"],
    },

    status: {
      type: String,
      enum: {
        values: ["Lost", "Found"],
        message: "Status must be either Lost or Found",
      },
      required: [true, "Item status is required"],
    },

    category: {
      type: String,
      enum: {
        values: ["Electronics", "Bags", "Documents", "Accessories", "Others"],
        message: "Please select a valid category",
      },
      required: [true, "Category is required"],
    },

    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [1000, "Description must be under 1000 characters"],
    },

    location: {
      type: String,
      required: [true, "Location is required"],
      trim: true,
      maxlength: [200, "Location must be under 200 characters"],
    },

    date: {
      type: String,
      required: [true, "Date is required"],
      trim: true,
    },

    contact: {
      type: String,
      required: [true, "Contact number is required"],
      trim: true,
      maxlength: [30, "Contact number must be under 30 characters"],
    },

    image: {
      type: String,
      default: "",
    },

    resolved: {
      type: Boolean,
      default: false,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

itemSchema.index({ name: "text", description: "text", location: "text" });

const Item = mongoose.model("Item", itemSchema);

module.exports = Item;
