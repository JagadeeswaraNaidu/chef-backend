import mongoose from "mongoose";

const deliverySchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },

    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    status: {
      type: String,
      enum: [
        "available",
        "accepted",
        "picked_up",
        "out_for_delivery",
        "delivered",
      ],
      default: "available",
    },

    earning: {
      type: Number,
      default: 50, // fixed for now
    },
  },
  { timestamps: true }
);

export default mongoose.model("Delivery", deliverySchema);
