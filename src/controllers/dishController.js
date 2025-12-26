import Dish from "../models/Dish.js";

// Add new dish
export const addDish = async (req, res) => {
  try {
    const {
      name,
      category,
      cuisine,
      isVeg,
      description,
      price,
      portion,
      prepTime,
      spiceLevel,
      ingredients,
      allergens,
      stock,
      available,
      photos,
    } = req.body;

    const dish = await Dish.create({
      homemaker: req.user._id,
      name,
      category,
      cuisine,
      isVeg,
      description,
      price,
      portion,
      prepTime,
      spiceLevel,
      ingredients: ingredients?.split(",").map((i) => i.trim()),
      allergens: allergens?.split(",").map((i) => i.trim()),
      stock,
      isAvailable: available,
      photos: photos || [],
    });

    res.status(201).json({
      success: true,
      message: "Dish added successfully",
      dish,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get homemaker's dishes
export const getMyDishes = async (req, res) => {
  try {
    const dishes = await Dish.find({ homemaker: req.user._id });

    res.json({
      success: true,
      count: dishes.length,
      dishes,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update dish
export const updateDish = async (req, res) => {
  try {
    const dish = await Dish.findOneAndUpdate(
      { _id: req.params.id, homemaker: req.user._id },
      req.body,
      { new: true }
    );

    if (!dish) {
      return res.status(404).json({
        success: false,
        message: "Dish not found",
      });
    }

    res.json({
      success: true,
      message: "Dish updated",
      dish,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete dish
export const deleteDish = async (req, res) => {
  try {
    const dish = await Dish.findOneAndDelete({
      _id: req.params.id,
      homemaker: req.user._id,
    });

    if (!dish) {
      return res.status(404).json({
        success: false,
        message: "Dish not found",
      });
    }

    res.json({
      success: true,
      message: "Dish deleted",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
