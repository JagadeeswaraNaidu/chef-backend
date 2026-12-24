import Dish from "../models/Dish.js";
import { isValidObjectId } from "../validations/commonValidation.js";

const normalizeList = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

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
      isAvailable,
      photos,
    } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({ success: false, message: "Dish name is required" });
    }
    if (!category?.trim()) {
      return res.status(400).json({ success: false, message: "Category is required" });
    }

    const numericPrice = Number(price);
    const numericStock = Number(stock);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return res.status(400).json({ success: false, message: "Price must be a positive number" });
    }
    if (!Number.isFinite(numericStock) || numericStock < 0) {
      return res.status(400).json({ success: false, message: "Stock must be 0 or greater" });
    }

    const availability =
      typeof isAvailable === "boolean"
        ? isAvailable
        : typeof available === "boolean"
          ? available
          : true;

    const dish = await Dish.create({
      homemaker: req.user._id,
      name: name.trim(),
      category: category.trim(),
      cuisine: cuisine?.trim() || "Other",
      isVeg: Boolean(isVeg),
      description: description?.trim() || "",
      price: numericPrice,
      portion: portion?.trim() || "",
      prepTime: prepTime !== undefined && prepTime !== "" ? Number(prepTime) : 30,
      spiceLevel: Math.min(3, Math.max(0, Number(spiceLevel) || 0)),
      ingredients: normalizeList(ingredients),
      allergens: normalizeList(allergens),
      stock: numericStock,
      isAvailable: availability,
      photos: Array.isArray(photos) ? photos.filter(Boolean) : photos ? [photos] : [],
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
    const dishes = await Dish.find({ homemaker: req.user._id }).sort({ createdAt: -1 });

    res.json({
      success: true,
      count: dishes.length,
      dishes,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update dish (whitelisted fields, ownership enforced)
export const updateDish = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid dish ID" });
    }

    const updates = {};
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
      isAvailable,
      photos,
    } = req.body;

    if (name !== undefined) updates.name = String(name).trim();
    if (category !== undefined) updates.category = String(category).trim();
    if (cuisine !== undefined) updates.cuisine = String(cuisine).trim();
    if (isVeg !== undefined) updates.isVeg = Boolean(isVeg);
    if (description !== undefined) updates.description = String(description).trim();
    if (price !== undefined) {
      const numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
        return res.status(400).json({ success: false, message: "Price must be a positive number" });
      }
      updates.price = numericPrice;
    }
    if (portion !== undefined) updates.portion = String(portion).trim();
    if (prepTime !== undefined && prepTime !== "") updates.prepTime = Number(prepTime);
    if (spiceLevel !== undefined) updates.spiceLevel = Math.min(3, Math.max(0, Number(spiceLevel) || 0));
    if (ingredients !== undefined) updates.ingredients = normalizeList(ingredients);
    if (allergens !== undefined) updates.allergens = normalizeList(allergens);
    if (stock !== undefined) {
      const numericStock = Number(stock);
      if (!Number.isFinite(numericStock) || numericStock < 0) {
        return res.status(400).json({ success: false, message: "Stock must be 0 or greater" });
      }
      updates.stock = numericStock;
    }
    if (typeof isAvailable === "boolean") updates.isAvailable = isAvailable;
    else if (typeof available === "boolean") updates.isAvailable = available;
    if (photos !== undefined) {
      updates.photos = Array.isArray(photos) ? photos.filter(Boolean) : photos ? [photos] : [];
    }

    const dish = await Dish.findOneAndUpdate(
      { _id: req.params.id, homemaker: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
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
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid dish ID" });
    }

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
