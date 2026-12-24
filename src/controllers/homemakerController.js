import HomeMakerProfile, { defaultSchedule } from "../models/HomeMakerProfile.js";
import User from "../models/User.js";
import Dish from "../models/Dish.js";
import Order from "../models/Order.js";
import Review from "../models/Review.js";
import { isValidObjectId } from "../validations/commonValidation.js";

// Public: list all homemakers
export const getAllHomeMakers = async (req, res) => {
  try {
    const profiles = await HomeMakerProfile.find()
      .populate("user", "name avatar bio address phone languages")
      .sort({ rating: -1 });

    res.json({
      success: true,
      count: profiles.length,
      homemakers: profiles,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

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

    const kitchenName = req.body.kitchenName?.trim() || `${req.user.name}'s Kitchen`;
    const profile = await HomeMakerProfile.create({
      user: req.user._id,
      kitchenName,
      description: req.body.description || "",
      address: req.body.address || "",
      languages: Array.isArray(req.body.languages) ? req.body.languages : ["English"],
      schedule: req.body.schedule || defaultSchedule(),
    });

    res.status(201).json({
      success: true,
      message: "Kitchen profile created",
      profile,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get own kitchen profile (auto-initializes if missing for seamless UX)
export const getKitchenProfile = async (req, res) => {
  try {
    let profile = await HomeMakerProfile.findOne({ user: req.user._id });

    if (!profile) {
      profile = await HomeMakerProfile.create({
        user: req.user._id,
        kitchenName: `${req.user.name}'s Kitchen`,
        description: req.user.bio || "",
        address: req.user.address || "",
        languages: req.user.languages || ["English"],
      });
    }

    res.json({
      success: true,
      profile,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update kitchen profile (whitelisted + upsert)
export const updateKitchenProfile = async (req, res) => {
  try {
    const allowedFields = [
      "kitchenName",
      "description",
      "address",
      "languages",
      "isAvailable",
      "isPaused",
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const setOnInsert = { user: req.user._id };
    if (updates.kitchenName === undefined) {
      setOnInsert.kitchenName = `${req.user.name}'s Kitchen`;
    }

    const profile = await HomeMakerProfile.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: updates,
        $setOnInsert: setOnInsert,
      },
      { new: true, upsert: true, runValidators: true }
    );

    // Sync user display fields so marketplace stays updated
    const userUpdates = {};
    if (updates.kitchenName !== undefined) userUpdates.name = updates.kitchenName;
    if (updates.description !== undefined) userUpdates.bio = updates.description;
    if (updates.address !== undefined) userUpdates.address = updates.address;
    if (updates.languages !== undefined) userUpdates.languages = updates.languages;
    if (Object.keys(userUpdates).length > 0) {
      await User.findByIdAndUpdate(req.user._id, { $set: userUpdates });
    }

    res.json({
      success: true,
      message: "Kitchen profile updated",
      profile,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get own kitchen schedule
export const getMySchedule = async (req, res) => {
  try {
    let profile = await HomeMakerProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = await HomeMakerProfile.create({
        user: req.user._id,
        kitchenName: `${req.user.name}'s Kitchen`,
      });
    }

    res.json({
      success: true,
      schedule: profile.schedule || defaultSchedule(),
      isPaused: Boolean(profile.isPaused),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update kitchen schedule
export const updateKitchenSchedule = async (req, res) => {
  try {
    const { schedule, isPaused } = req.body;
    const updates = {};

    if (schedule && typeof schedule === "object") {
      const validDays = [
        "monday",
        "tuesday",
        "wednesday",
        "thursday",
        "friday",
        "saturday",
        "sunday",
      ];
      for (const day of validDays) {
        if (schedule[day] !== undefined) {
          updates[`schedule.${day}`] = {
            open: Boolean(schedule[day].open),
            start: String(schedule[day].start || "09:00"),
            end: String(schedule[day].end || "21:00"),
          };
        }
      }
    }

    if (typeof isPaused === "boolean") {
      updates.isPaused = isPaused;
      updates.isAvailable = !isPaused;
    }

    const profile = await HomeMakerProfile.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: updates,
        $setOnInsert: {
          user: req.user._id,
          kitchenName: `${req.user.name}'s Kitchen`,
        },
      },
      { new: true, upsert: true }
    );

    res.json({
      success: true,
      message: "Kitchen schedule saved successfully",
      schedule: profile.schedule,
      isPaused: profile.isPaused,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Public: get a homemaker's kitchen schedule
export const getKitchenSchedule = async (req, res) => {
  try {
    const { homemakerId } = req.params;
    if (!isValidObjectId(homemakerId)) {
      return res.status(400).json({ success: false, message: "Invalid homemaker ID" });
    }

    const profile = await HomeMakerProfile.findOne({ user: homemakerId });
    if (!profile) {
      return res.json({
        success: true,
        schedule: defaultSchedule(),
        isPaused: false,
      });
    }

    res.json({
      success: true,
      schedule: profile.schedule || defaultSchedule(),
      isPaused: Boolean(profile.isPaused),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// HomeMaker dashboard statistics
export const getHomeMakerStats = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [activeDishes, totalDishes, allOrders, profile, reviewCount] = await Promise.all([
      Dish.countDocuments({ homemaker: req.user._id, isAvailable: true }),
      Dish.countDocuments({ homemaker: req.user._id }),
      Order.find({ homemaker: req.user._id })
        .populate("customer", "name phone")
        .populate("items.dish", "name price")
        .sort({ createdAt: -1 }),
      HomeMakerProfile.findOne({ user: req.user._id }),
      Review.countDocuments({ homemaker: req.user._id }),
    ]);

    const ordersToday = allOrders.filter((o) => new Date(o.createdAt) >= startOfDay);
    const earningsToday = ordersToday
      .filter((o) => o.status !== "cancelled")
      .reduce((sum, o) => sum + (o.subtotal || o.totalAmount || 0), 0);

    const pendingOrders = allOrders.filter((o) =>
      ["placed", "accepted", "cooking"].includes(o.status)
    ).length;

    res.json({
      success: true,
      stats: {
        activeDishes,
        totalDishes,
        ordersToday: ordersToday.length,
        pendingOrders,
        earningsToday: Number(earningsToday.toFixed(2)),
        totalOrders: allOrders.length,
        rating: Number((profile?.rating || 0).toFixed(1)),
        totalReviews: reviewCount,
      },
      recentOrders: allOrders.slice(0, 5),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
