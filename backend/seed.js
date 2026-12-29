const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("./models/User");
const Item = require("./models/Item");

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for seeding...");

    const adminEmail = process.env.ADMIN_EMAIL || "admin@findora.com";
    const adminPassword = process.env.ADMIN_PASSWORD || "admin123";

    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      admin = await User.create({
        name: "Findora Admin",
        email: adminEmail,
        password: hashedPassword,
        role: "admin",
      });
      console.log(`Admin user created: ${adminEmail}`);
    } else {
      console.log(`Admin user already exists: ${adminEmail}`);
    }

    const existingItems = await Item.countDocuments();
    if (existingItems === 0) {
      await Item.insertMany([
        {
          name: "iPhone 13",
          description:
            "Black iPhone 13 with a transparent silicone case found near platform 4 ticket counter at Chennai Central.",
          status: "Found",
          category: "Electronics",
          location: "Chennai Central",
          date: "2026-12-20",
          contact: "9876543210",
          image: "📱",
          user: admin._id,
        },
        {
          name: "Blue Backpack",
          description:
            "Navy blue Wildcraft backpack containing notebooks and a water bottle. Lost near Tambaram Bus Stand.",
          status: "Lost",
          category: "Bags",
          location: "Tambaram Bus Stand",
          date: "2026-12-22",
          contact: "9876543211",
          image: "🎒",
          user: admin._id,
        },
        {
          name: "Smart Watch",
          description:
            "Black strap smart watch found near the food court seating area inside Phoenix Mall.",
          status: "Found",
          category: "Electronics",
          location: "Phoenix Mall, Velachery",
          date: "2026-12-24",
          contact: "9876543212",
          image: "⌚",
          user: admin._id,
        },
        {
          name: "College ID Card",
          description:
            "Engineering college ID card lost near the main gate canteen area on campus.",
          status: "Lost",
          category: "Documents",
          location: "Anna University Campus",
          date: "2026-12-25",
          contact: "9876543213",
          image: "🪪",
          user: admin._id,
        },
      ]);
      console.log("Sample items seeded successfully!");
    } else {
      console.log(`Database already has ${existingItems} items; skipping sample items.`);
    }

    await mongoose.disconnect();
    console.log("Seeding complete.");
  } catch (error) {
    console.error("Seed error:", error.message);
    process.exit(1);
  }
};

seedDatabase();
