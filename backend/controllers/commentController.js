const mongoose = require("mongoose");
const Comment = require("../models/Comment");
const Item = require("../models/Item");
const { createNotification } = require("../utils/notify");

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const getComments = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid item ID" });
    }

    const comments = await Comment.find({ item: id })
      .populate("user", "name role")
      .sort({ createdAt: 1 });

    res.status(200).json(comments);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch comments",
      error: error.message,
    });
  }
};

const addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const text = req.body.text?.trim();

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid item ID" });
    }

    if (!text) {
      return res.status(400).json({ message: "Comment cannot be empty" });
    }

    const item = await Item.findById(id);
    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    const comment = await Comment.create({
      item: item._id,
      user: req.user.id,
      text,
    });

    await comment.populate("user", "name role");

    if (item.user.toString() !== req.user.id) {
      await createNotification({
        user: item.user,
        type: "comment_added",
        title: `New comment on "${item.name}"`,
        message: `${req.user.name}: "${text.slice(0, 80)}${
          text.length > 80 ? "..." : ""
        }"`,
        link: `/item/${item._id}`,
      });
    }

    res.status(201).json({
      message: "Comment posted!",
      comment,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0]?.message;
      return res.status(400).json({ message: firstError || "Invalid comment" });
    }
    res.status(500).json({
      message: "Failed to post comment",
      error: error.message,
    });
  }
};

const deleteComment = async (req, res) => {
  try {
    const { id, commentId } = req.params;
    if (!isValidObjectId(id) || !isValidObjectId(commentId)) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    const comment = await Comment.findOne({ _id: commentId, item: id });
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    const item = await Item.findById(id);
    const isAuthor = comment.user.toString() === req.user.id;
    const isItemOwner = item && item.user.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";

    if (!isAuthor && !isItemOwner && !isAdmin) {
      return res.status(403).json({
        message: "Not authorized to delete this comment",
      });
    }

    await comment.deleteOne();

    res.status(200).json({ message: "Comment deleted" });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete comment",
      error: error.message,
    });
  }
};

module.exports = { getComments, addComment, deleteComment };
