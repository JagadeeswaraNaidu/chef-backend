import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },

    email: { type: String, required: true, unique: true, lowercase: true, trim: true },

    password: { type: String, required: true },

    phone: { type: String, required: true, trim: true },

    role: {
      type: String,
      enum: ["customer", "homemaker", "driver"],
      required: true,
    },

    avatar: { type: String, default: "" },

    bio: { type: String, default: "" },

    address: { type: String, default: "" },

    addresses: { type: [addressSchema], default: [] },

    languages: { type: [String], default: ["English"] },

    preferences: {
      vegOnly: { type: Boolean, default: false },
      notifications: { type: Boolean, default: true },
    },

    // Driver-specific fields
    vehicleType: { type: String, default: "Car" },
    vehicleModel: { type: String, default: "" },
    licensePlate: { type: String, default: "" },
    serviceRadius: { type: Number, default: 10 },
    isOnline: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
