import Dish from "../models/Dish.js";

// GET ALL DISHES (already exists)
export const browseDishes = async (req, res) => {
  try {
    const dishes = await Dish.find({ isAvailable: true })
      .populate("homemaker", "name avatar bio address");

    res.json({
      success: true,
      dishes,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ✅ GET SINGLE DISH BY ID (NEW)
export const getDishById = async (req, res) => {
  try {
    const dish = await Dish.findById(req.params.id)
      .populate("homemaker", "name avatar bio address");

    if (!dish) {
      return res.status(404).json({
        success: false,
        message: "Dish not found",
      });
    }

    res.json({
      success: true,
      dish,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
