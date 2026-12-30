require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDB = require("../config/db");
const User = require("../models/User");

const run = async () => {
    const email = process.argv[2];
    const password = process.argv[3];

    if (!email || !password) {
        console.error("Usage: node scripts/createAdmin.js <email> <password>");
        process.exit(1);
    }

    if (password.length < 8) {
        console.error("Password must be at least 8 characters");
        process.exit(1);
    }

    await connectDB();

    const existing = await User.findOne({ email: email.toLowerCase() });

    if (existing) {
        existing.role = "TRACE ADMIN";
        existing.account_status = "APPROVED";
        existing.password_hash = await bcrypt.hash(password, 12);
        await existing.save();
        console.log(`Updated existing user ${email} to an approved TRACE ADMIN account.`);
    } else {
        await User.create({
            email: email.toLowerCase(),
            password_hash: await bcrypt.hash(password, 12),
            role: "TRACE ADMIN",
            account_status: "APPROVED",
        });
        console.log(`Created TRACE ADMIN account for ${email}.`);
    }

    await mongoose.disconnect();
    process.exit(0);
};

run().catch((error) => {
    console.error(error);
    process.exit(1);
});
