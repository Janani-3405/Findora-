const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const formatUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
  savedItems: (user.savedItems || []).map((id) =>
    typeof id === "object" && id._id ? id._id.toString() : id.toString()
  ),
  createdAt: user.createdAt,
});

const generateToken = (user) =>
  jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

// Register user
const registerUser = async (req, res) => {
  try {
    const name = req.body.name?.trim();
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please fill all fields",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters long",
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      role: "user",
    });

    await newUser.save();

    const token = generateToken(newUser);

    res.status(201).json({
      message: "Registration successful!",
      token,
      user: formatUser(newUser),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0]?.message;
      return res.status(400).json({ message: firstError || "Invalid input" });
    }
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// Login user
const loginUser = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please enter email and password",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        message: "User not found. Please register.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const token = generateToken(user);

    res.status(200).json({
      message: "Login successful!",
      token,
      user: formatUser(user),
    });
  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// Get current logged-in user
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ user: formatUser(user) });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch profile",
      error: error.message,
    });
  }
};

// Update current logged-in user profile
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (typeof req.body.name === "string") {
      const trimmedName = req.body.name.trim();
      if (trimmedName.length < 2) {
        return res.status(400).json({
          message: "Name must be at least 2 characters long",
        });
      }
      user.name = trimmedName;
    }

    if (req.body.newPassword) {
      if (!req.body.currentPassword) {
        return res.status(400).json({
          message: "Please enter your current password to set a new one",
        });
      }

      const isMatch = await bcrypt.compare(
        req.body.currentPassword,
        user.password
      );

      if (!isMatch) {
        return res.status(400).json({
          message: "Current password is incorrect",
        });
      }

      if (req.body.newPassword.length < 6) {
        return res.status(400).json({
          message: "New password must be at least 6 characters long",
        });
      }

      user.password = await bcrypt.hash(req.body.newPassword, 10);
    }

    await user.save();

    res.status(200).json({
      message: "Profile updated successfully!",
      user: formatUser(user),
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0]?.message;
      return res.status(400).json({ message: firstError || "Invalid input" });
    }
    res.status(500).json({
      message: "Failed to update profile",
      error: error.message,
    });
  }
};

// Get saved items for logged-in user
const getSavedItems = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate({
      path: "savedItems",
      populate: { path: "user", select: "name email" },
      options: { sort: { createdAt: -1 } },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json(user.savedItems || []);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch saved items",
      error: error.message,
    });
  }
};

// Toggle bookmark/save on an item
const toggleSavedItem = async (req, res) => {
  try {
    const mongoose = require("mongoose");
    const { itemId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({ message: "Invalid item ID" });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const existingIndex = user.savedItems.findIndex(
      (id) => id.toString() === itemId
    );
    let saved = false;

    if (existingIndex >= 0) {
      user.savedItems.splice(existingIndex, 1);
      saved = false;
    } else {
      user.savedItems.push(itemId);
      saved = true;
    }

    await user.save();

    res.status(200).json({
      message: saved ? "Item saved to your watchlist!" : "Item removed from saved list.",
      saved,
      savedItems: user.savedItems.map((id) => id.toString()),
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update saved items",
      error: error.message,
    });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  getSavedItems,
  toggleSavedItem,
};
