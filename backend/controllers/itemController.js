const mongoose = require("mongoose");
const Item = require("../models/Item");
const User = require("../models/User");
const Claim = require("../models/Claim");
const Comment = require("../models/Comment");
const { findMatchesForItem } = require("../utils/matchHelper");
const { createNotification } = require("../utils/notify");

const escapeRegex = (text) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const ALLOWED_IMAGE_PREFIXES = ["data:image/", "http://", "https://"];

const sanitizeImage = (image) => {
  if (!image || typeof image !== "string") return "";
  const trimmed = image.trim();
  if (trimmed.length === 0) return "";
  if (
    ALLOWED_IMAGE_PREFIXES.some((prefix) => trimmed.startsWith(prefix)) ||
    trimmed.length <= 16
  ) {
    return trimmed;
  }
  return "";
};

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// 1. Create Item (also triggers smart opposite-status matching notifications)
const createItem = async (req, res) => {
  try {
    const {
      name,
      status,
      category,
      description,
      location,
      date,
      contact,
      image,
    } = req.body;

    if (
      !name?.trim() ||
      !status ||
      !category ||
      !description?.trim() ||
      !location?.trim() ||
      !date?.trim() ||
      !contact?.trim()
    ) {
      return res.status(400).json({
        message: "Please fill all required item fields",
      });
    }

    const newItem = new Item({
      name: name.trim(),
      status,
      category,
      description: description.trim(),
      location: location.trim(),
      date: date.trim(),
      contact: contact.trim(),
      image: sanitizeImage(image),
      user: req.user.id,
    });

    await newItem.save();
    await newItem.populate("user", "name email");

    // Check for smart matches asynchronously without blocking creation response
    let matchesCount = 0;
    try {
      const matches = await findMatchesForItem(Item, newItem, 3);
      matchesCount = matches.length;

      if (matches.length > 0) {
        const best = matches[0];
        await createNotification({
          user: req.user.id,
          type: "item_match",
          title: `Possible match found for "${newItem.name}"!`,
          message: `"${best.item.name}" (${best.score}% match) in ${best.item.location} might match your report.`,
          link: `/item/${best.item._id}`,
        });

        // Notify the top match owner if it's a different user
        const matchedOwnerId =
          best.item.user?._id?.toString() || best.item.user?.toString();
        if (matchedOwnerId && matchedOwnerId !== req.user.id) {
          await createNotification({
            user: matchedOwnerId,
            type: "item_match",
            title: `New possible match for "${best.item.name}"`,
            message: `Someone just posted "${newItem.name}" (${best.score}% match) near ${newItem.location}.`,
            link: `/item/${newItem._id}`,
          });
        }
      }
    } catch (matchErr) {
      console.error("Smart match check failed:", matchErr.message);
    }

    res.status(201).json({
      message: "Item reported successfully!",
      item: newItem,
      matchesCount,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0]?.message;
      return res.status(400).json({ message: firstError || "Invalid item data" });
    }
    res.status(500).json({
      message: "Failed to report item",
      error: error.message,
    });
  }
};

// 2. Get Public Community Stats
const getPublicStats = async (req, res) => {
  try {
    const [totalItems, lostItems, foundItems, resolvedItems, totalUsers] =
      await Promise.all([
        Item.countDocuments(),
        Item.countDocuments({ status: "Lost", resolved: false }),
        Item.countDocuments({ status: "Found", resolved: false }),
        Item.countDocuments({ resolved: true }),
        User.countDocuments(),
      ]);

    res.status(200).json({
      totalItems,
      lostItems,
      foundItems,
      resolvedItems,
      totalUsers,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch community stats",
      error: error.message,
    });
  }
};

// 3. Get All Items (supports search, status, category, sort, limit)
const getAllItems = async (req, res) => {
  try {
    const { search, status, category, sort, limit } = req.query;
    const filter = {};

    if (status === "Lost" || status === "Found") {
      filter.status = status;
    } else if (status === "Resolved") {
      filter.resolved = true;
    } else if (status === "Active") {
      filter.resolved = false;
    }

    if (category && category !== "All Categories" && category !== "All") {
      filter.category = category;
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [
        { name: regex },
        { description: regex },
        { location: regex },
        { category: regex },
      ];
    }

    let sortObj = { createdAt: -1 };
    if (sort === "oldest") {
      sortObj = { createdAt: 1 };
    } else if (sort === "name") {
      sortObj = { name: 1 };
    }

    let query = Item.find(filter)
      .populate("user", "name email")
      .sort(sortObj);

    const parsedLimit = Number.parseInt(limit, 10);
    if (!Number.isNaN(parsedLimit) && parsedLimit > 0 && parsedLimit <= 100) {
      query = query.limit(parsedLimit);
    }

    const items = await query;

    res.status(200).json(items);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch items",
      error: error.message,
    });
  }
};

// 4. Get Logged-in User Items
const getMyItems = async (req, res) => {
  try {
    const items = await Item.find({
      user: req.user.id,
    })
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(items);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch your items",
      error: error.message,
    });
  }
};

// 5. Get Single Item by ID
const getItemById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid item ID" });
    }

    const item = await Item.findById(id).populate("user", "name email");

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    res.status(200).json(item);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch item details",
      error: error.message,
    });
  }
};

// 6. Get Smart Matches for an Item
const getItemMatches = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid item ID" });
    }

    const item = await Item.findById(id);
    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    const matches = await findMatchesForItem(Item, item, 4);

    res.status(200).json(matches);
  } catch (error) {
    res.status(500).json({
      message: "Failed to find matches",
      error: error.message,
    });
  }
};

// 7. Update Item (owner or admin)
const updateItem = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid item ID" });
    }

    const item = await Item.findById(id);

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    const isOwner = item.user.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: "You are not authorized to update this item",
      });
    }

    const allowedFields = [
      "name",
      "status",
      "category",
      "description",
      "location",
      "date",
      "contact",
      "resolved",
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        item[field] =
          typeof req.body[field] === "string"
            ? req.body[field].trim()
            : req.body[field];
      }
    }

    if (req.body.image !== undefined) {
      item.image = sanitizeImage(req.body.image);
    }

    await item.save();
    await item.populate("user", "name email");

    res.status(200).json({
      message: "Item updated successfully!",
      item,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0]?.message;
      return res.status(400).json({ message: firstError || "Invalid item data" });
    }
    res.status(500).json({
      message: "Failed to update item",
      error: error.message,
    });
  }
};

// 8. Delete Item (owner or admin) + clean up related claims/comments
const deleteItem = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid item ID" });
    }

    const item = await Item.findById(id);

    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    const isOwner = item.user.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: "You are not authorized to delete this item",
      });
    }

    await Promise.all([
      Claim.deleteMany({ item: item._id }),
      Comment.deleteMany({ item: item._id }),
      User.updateMany(
        { savedItems: item._id },
        { $pull: { savedItems: item._id } }
      ),
      item.deleteOne(),
    ]);

    res.status(200).json({
      message: "Item deleted successfully!",
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete item",
      error: error.message,
    });
  }
};

// 9. Admin Dashboard Data (includes claims & stats)
const getAdminDashboard = async (req, res) => {
  try {
    const [items, users, claims] = await Promise.all([
      Item.find().populate("user", "name email role").sort({ createdAt: -1 }),
      User.find().select("-password").sort({ createdAt: -1 }),
      Claim.find()
        .populate("item", "name status category resolved")
        .populate("claimant", "name email")
        .populate("itemOwner", "name email")
        .sort({ createdAt: -1 }),
    ]);

    const stats = {
      totalItems: items.length,
      lostItems: items.filter((i) => i.status === "Lost").length,
      foundItems: items.filter((i) => i.status === "Found").length,
      resolvedItems: items.filter((i) => i.resolved).length,
      totalUsers: users.length,
      totalClaims: claims.length,
      pendingClaims: claims.filter((c) => c.status === "Pending").length,
    };

    res.status(200).json({
      stats,
      items,
      users: users.map((u) => ({
        id: u._id.toString(),
        name: u.name,
        email: u.email,
        role: u.role,
        createdAt: u.createdAt,
      })),
      claims,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to load admin dashboard",
      error: error.message,
    });
  }
};

module.exports = {
  createItem,
  getPublicStats,
  getAllItems,
  getMyItems,
  getItemById,
  getItemMatches,
  updateItem,
  deleteItem,
  getAdminDashboard,
};
