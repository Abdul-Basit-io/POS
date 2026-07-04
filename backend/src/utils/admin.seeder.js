import connectDB from "../config/db.js";
import userModel from "../models/user.model.js";

async function seedAdmin() {
  try {
    await connectDB();
    const admin = await userModel.findOne({ role: "admin" });

    if (admin) {
      console.log("Admin already exists");
      process.exit(0);
    }

    await userModel.create({
      name: "Super Admin",
      email: "admin@example.com",
      password: "password",
      role: "admin",
      status: "active",
      isPasswordSet: true,
    });

    console.log("Admin created successfully");
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

seedAdmin();