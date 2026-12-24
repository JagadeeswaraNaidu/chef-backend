import Dish from "../models/Dish.js";
import HomeMakerProfile from "../models/HomeMakerProfile.js";
import Review from "../models/Review.js";
import { isValidObjectId } from "../validations/commonValidation.js";

// GET ALL AVAILABLE DISHES with optional filters
export const browseDishes = async (req, res) => {
  try {
    const { search, type, category, cuisine, maxPrice, sort } = req.query;
    const filter = { isAvailable: true };

    if (type === "veg") filter.isVeg = true;
    else if (type === "non-veg") filter.isVeg = false;

    if (category && category !== "all") {
      filter.category = new RegExp(`^${String(category).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    }

    if (cuisine && cuisine !== "all") {
      filter.cuisine = new RegExp(`^${String(cuisine).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    }

    if (maxPrice !== undefined && maxPrice !== "" && Number.isFinite(Number(maxPrice))) {
      filter.price = { $lte: Number(maxPrice) };
    }

    if (search && String(search).trim()) {
      const escaped = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: new RegExp(escaped, "i") },
        { description: new RegExp(escaped, "i") },
        { cuisine: new RegExp(escaped, "i") },
      ];
    }

    let sortObj = { createdAt: -1 };
    if (sort === "price_asc") sortObj = { price: 1 };
    else if (sort === "price_desc") sortObj = { price: -1 };
    else if (sort === "prep_time") sortObj = { prepTime: 1 };

    const dishes = await Dish.find(filter)
      .populate("homemaker", "name avatar bio address phone")
      .sort(sortObj)
      .lean();

    const homemakerIds = [...new Set(dishes.map((d) => String(d.homemaker?._id)).filter(Boolean))];
    const profiles = await HomeMakerProfile.find({ user: { $in: homemakerIds } }).lean();
    const profileMap = new Map(profiles.map((p) => [String(p.user), p]));

    const enrichedDishes = dishes.map((dish) => {
      const profile = profileMap.get(String(dish.homemaker?._id));
      return {
        ...dish,
        rating: profile?.rating ? Number(profile.rating.toFixed(1)) : 0,
        kitchenName: profile?.kitchenName || dish.homemaker?.name || "Home Kitchen",
        kitchenPaused: Boolean(profile?.isPaused),
      };
    });

    res.json({
      success: true,
      count: enrichedDishes.length,
      dishes: enrichedDishes,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET SINGLE DISH BY ID with homemaker profile, schedule, and reviews
export const getDishById = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid dish ID" });
    }

    const dish = await Dish.findById(req.params.id)
      .populate("homemaker", "name avatar bio address phone")
      .lean();

    if (!dish) {
      return res.status(404).json({
        success: false,
        message: "Dish not found",
      });
    }

    const homemakerId = dish.homemaker?._id || dish.homemaker;
    const [profile, reviews] = await Promise.all([
      HomeMakerProfile.findOne({ user: homemakerId }).lean(),
      Review.find({ homemaker: homemakerId })
        .populate("customer", "name avatar")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    res.json({
      success: true,
      dish: {
        ...dish,
        rating: profile?.rating ? Number(profile.rating.toFixed(1)) : 0,
        reviewsCount: reviews.length,
        kitchenName: profile?.kitchenName || dish.homemaker?.name || "Home Kitchen",
        kitchenPaused: Boolean(profile?.isPaused),
        kitchenSchedule: profile?.schedule || null,
        reviews,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
