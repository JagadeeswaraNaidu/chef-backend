// models/Dish.js
import mongoose from "mongoose";

const dishSchema = new mongoose.Schema(
  {
    homemaker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    name: { type: String, required: true },

    category: { type: String, required: true },

    cuisine: { type: String },

    isVeg: { type: Boolean, required: true },

    description: { type: String },

    price: { type: Number, required: true },

    portion: { type: String },

    prepTime: { type: Number },

    spiceLevel: { type: Number, default: 0 },

    ingredients: [{ type: String }],

    allergens: [{ type: String }],

    stock: { type: Number, required: true },

    isAvailable: { type: Boolean, default: true },

    photos: [{ type: String }],
  },
  { timestamps: true }
);

export default mongoose.model("Dish", dishSchema);
