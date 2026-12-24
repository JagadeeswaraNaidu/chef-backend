import User from "../models/User.js";
import HomeMakerProfile from "../models/HomeMakerProfile.js";
import { formatUserResponse } from "../services/authService.js";

export const getProfile = async (req, res) => {
  try {
    const user = formatUserResponse(req.user, false);
    res.status(200).json({
      success: true,
      message: "User profile fetched successfully",
      user,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const allowedFields = [
      "name",
      "phone",
      "avatar",
      "bio",
      "address",
      "addresses",
      "languages",
      "preferences",
      "vehicleType",
      "vehicleModel",
      "licensePlate",
      "serviceRadius",
      "isOnline",
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.name !== undefined && !String(updates.name).trim()) {
      return res.status(400).json({ success: false, message: "Name cannot be empty" });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Keep HomeMakerProfile in sync if homemaker updates basic kitchen info
    if (user.role === "homemaker") {
      const hmUpdates = {};
      if (updates.name !== undefined) hmUpdates.kitchenName = updates.name;
      if (updates.bio !== undefined) hmUpdates.description = updates.bio;
      if (updates.address !== undefined) hmUpdates.address = updates.address;
      if (updates.languages !== undefined) hmUpdates.languages = updates.languages;

      if (Object.keys(hmUpdates).length > 0) {
        const setOnInsert = { user: user._id };
        if (hmUpdates.kitchenName === undefined) {
          setOnInsert.kitchenName = user.name;
        }
        await HomeMakerProfile.findOneAndUpdate(
          { user: user._id },
          {
            $set: hmUpdates,
            $setOnInsert: setOnInsert,
          },
          { upsert: true, new: true }
        );
      }
    }

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: formatUserResponse(user, false),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
