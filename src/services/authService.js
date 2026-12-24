import bcrypt from "bcryptjs";
import User from "../models/User.js";
import HomeMakerProfile from "../models/HomeMakerProfile.js";
import generateToken from "../utils/generateToken.js";

const VALID_ROLES = ["customer", "homemaker", "driver"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const formatUserResponse = (user, includeToken = false) => {
  const data = {
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    avatar: user.avatar || "",
    bio: user.bio || "",
    address: user.address || "",
    addresses: user.addresses || [],
    languages: user.languages || ["English"],
    preferences: user.preferences || { vegOnly: false, notifications: true },
    vehicleType: user.vehicleType || "Car",
    vehicleModel: user.vehicleModel || "",
    licensePlate: user.licensePlate || "",
    serviceRadius: user.serviceRadius ?? 10,
    isOnline: user.isOnline ?? true,
    createdAt: user.createdAt,
  };

  if (includeToken) {
    data.token = generateToken(user._id);
  }

  return data;
};

export const signupService = async (data) => {
  const name = data.name?.trim();
  const email = data.email?.trim().toLowerCase();
  const password = data.password;
  const phone = data.phone?.trim();
  const role = data.role?.trim();

  if (!name) throw new Error("Name is required");
  if (!email || !EMAIL_REGEX.test(email)) throw new Error("A valid email is required");
  if (!password || password.length < 6) {
    throw new Error("Password must be at least 6 characters");
  }
  if (!phone) throw new Error("Phone number is required");
  if (!role || !VALID_ROLES.includes(role)) {
    throw new Error("Role must be customer, homemaker, or driver");
  }

  const existing = await User.findOne({ $or: [{ email }, { phone }] });
  if (existing) {
    if (existing.email === email) {
      throw new Error("Email already registered");
    }
    throw new Error("Phone number already registered");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    phone,
    role,
  });

  // Automatically create default kitchen profile for homemakers
  if (role === "homemaker") {
    await HomeMakerProfile.create({
      user: user._id,
      kitchenName: `${name}'s Kitchen`,
      description: "",
      address: "",
    });
  }

  return formatUserResponse(user, true);
};

export const loginService = async (identifier, password) => {
  const trimmed = identifier?.trim();
  if (!trimmed || !password) {
    throw new Error("Email/phone and password are required");
  }

  const normalizedEmail = trimmed.toLowerCase();
  const user = await User.findOne({
    $or: [{ email: normalizedEmail }, { phone: trimmed }],
  });

  if (!user) throw new Error("Invalid email/phone or password");

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) throw new Error("Invalid email/phone or password");

  return formatUserResponse(user, true);
};
