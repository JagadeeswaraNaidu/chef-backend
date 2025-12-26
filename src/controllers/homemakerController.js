import HomeMakerProfile from "../models/HomeMakerProfile.js";

// Create kitchen profile
export const createKitchenProfile = async (req, res) => {
  try {
    const existing = await HomeMakerProfile.findOne({ user: req.user._id });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Kitchen profile already exists",
      });
    }

    const profile = await HomeMakerProfile.create({
      user: req.user._id,
      kitchenName: req.body.kitchenName,
      description: req.body.description,
      address: req.body.address,
    });

    res.status(201).json({
      success: true,
      message: "Kitchen profile created",
      profile,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get own kitchen profile
export const getKitchenProfile = async (req, res) => {
  try {
    const profile = await HomeMakerProfile.findOne({
      user: req.user._id,
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Kitchen profile not found",
      });
    }

    res.json({
      success: true,
      profile,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update kitchen profile
export const updateKitchenProfile = async (req, res) => {
  try {
    const profile = await HomeMakerProfile.findOneAndUpdate(
      { user: req.user._id },
      req.body,
      { new: true }
    );

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Kitchen profile not found",
      });
    }

    res.json({
      success: true,
      message: "Kitchen profile updated",
      profile,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
