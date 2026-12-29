const mongoose = require("mongoose");
const Claim = require("../models/Claim");
const Item = require("../models/Item");
const { createNotification } = require("../utils/notify");

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// Submit a claim request on an item
const createClaim = async (req, res) => {
  try {
    const { itemId, message, proofDetails, contact } = req.body;

    if (!itemId || !isValidObjectId(itemId)) {
      return res.status(400).json({ message: "Valid item ID is required" });
    }

    if (!message?.trim() || !contact?.trim()) {
      return res.status(400).json({
        message: "Please provide a claim explanation and contact number",
      });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    if (item.resolved) {
      return res.status(400).json({
        message: "This item has already been marked as resolved",
      });
    }

    if (item.user.toString() === req.user.id) {
      return res.status(400).json({
        message: "You cannot submit a claim on your own item",
      });
    }

    const existingPending = await Claim.findOne({
      item: item._id,
      claimant: req.user.id,
      status: "Pending",
    });

    if (existingPending) {
      return res.status(400).json({
        message: "You already have a pending claim for this item",
      });
    }

    const claim = await Claim.create({
      item: item._id,
      claimant: req.user.id,
      itemOwner: item.user,
      message: message.trim(),
      proofDetails: (proofDetails || "").trim(),
      contact: contact.trim(),
    });

    await claim.populate([
      { path: "item", select: "name status category location image resolved" },
      { path: "claimant", select: "name email" },
      { path: "itemOwner", select: "name email" },
    ]);

    await createNotification({
      user: item.user,
      type: "claim_received",
      title: `New claim on "${item.name}"`,
      message: `${req.user.name} submitted a claim request. Review it in your Profile.`,
      link: `/profile?tab=incoming`,
    });

    res.status(201).json({
      message: "Claim request submitted successfully!",
      claim,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const firstError = Object.values(error.errors)[0]?.message;
      return res.status(400).json({ message: firstError || "Invalid claim" });
    }
    res.status(500).json({
      message: "Failed to submit claim",
      error: error.message,
    });
  }
};

// Claims submitted by current user
const getMyClaims = async (req, res) => {
  try {
    const claims = await Claim.find({ claimant: req.user.id })
      .populate("item", "name status category location date image resolved")
      .populate("itemOwner", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(claims);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch your claims",
      error: error.message,
    });
  }
};

// Claims received on current user's items
const getIncomingClaims = async (req, res) => {
  try {
    const claims = await Claim.find({ itemOwner: req.user.id })
      .populate("item", "name status category location date image resolved")
      .populate("claimant", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(claims);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch incoming claims",
      error: error.message,
    });
  }
};

// Approve or reject a claim (item owner or admin)
const respondToClaim = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, ownerNote } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid claim ID" });
    }

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Status must be Approved or Rejected",
      });
    }

    const claim = await Claim.findById(id).populate("item");
    if (!claim) {
      return res.status(404).json({ message: "Claim not found" });
    }

    const isOwner = claim.itemOwner.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: "Not authorized to respond to this claim",
      });
    }

    claim.status = status;
    if (typeof ownerNote === "string") {
      claim.ownerNote = ownerNote.trim();
    }
    await claim.save();

    if (status === "Approved" && claim.item) {
      await Item.findByIdAndUpdate(claim.item._id, { resolved: true });

      // Automatically reject other pending claims on the same item
      const otherPending = await Claim.find({
        item: claim.item._id,
        _id: { $ne: claim._id },
        status: "Pending",
      });

      if (otherPending.length > 0) {
        await Claim.updateMany(
          {
            item: claim.item._id,
            _id: { $ne: claim._id },
            status: "Pending",
          },
          {
            $set: {
              status: "Rejected",
              ownerNote: "Another claim was approved for this item.",
            },
          }
        );

        await Promise.all(
          otherPending.map((other) =>
            createNotification({
              user: other.claimant,
              type: "claim_rejected",
              title: `Claim closed for "${claim.item.name}"`,
              message: "Another claim was approved and this item is now resolved.",
              link: `/profile?tab=claims`,
            })
          )
        );
      }
    }

    const itemName = claim.item?.name || "an item";
    await createNotification({
      user: claim.claimant,
      type: status === "Approved" ? "claim_approved" : "claim_rejected",
      title:
        status === "Approved"
          ? `Claim approved for "${itemName}"!`
          : `Claim rejected for "${itemName}"`,
      message:
        claim.ownerNote ||
        (status === "Approved"
          ? "The owner approved your claim. Contact them to arrange pickup."
          : "The owner declined your claim request."),
      link: `/item/${claim.item?._id || ""}`,
    });

    await claim.populate([
      { path: "item", select: "name status category location date image resolved" },
      { path: "claimant", select: "name email" },
      { path: "itemOwner", select: "name email" },
    ]);

    res.status(200).json({
      message: `Claim ${status.toLowerCase()} successfully!`,
      claim,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to respond to claim",
      error: error.message,
    });
  }
};

// Withdraw a pending claim (claimant or admin)
const deleteClaim = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid claim ID" });
    }

    const claim = await Claim.findById(id);
    if (!claim) {
      return res.status(404).json({ message: "Claim not found" });
    }

    const isClaimant = claim.claimant.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";

    if (!isClaimant && !isAdmin) {
      return res.status(403).json({
        message: "Not authorized to withdraw this claim",
      });
    }

    await claim.deleteOne();

    res.status(200).json({ message: "Claim withdrawn successfully!" });
  } catch (error) {
    res.status(500).json({
      message: "Failed to withdraw claim",
      error: error.message,
    });
  }
};

module.exports = {
  createClaim,
  getMyClaims,
  getIncomingClaims,
  respondToClaim,
  deleteClaim,
};
