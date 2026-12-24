import mongoose from "mongoose";

const deliverySchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
    },

    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    pickup: {
      name: { type: String, default: "" },
      address: { type: String, default: "" },
      phone: { type: String, default: "" },
    },

    dropoff: {
      name: { type: String, default: "" },
      address: { type: String, default: "" },
      phone: { type: String, default: "" },
    },

    distance: { type: Number, default: 3.2 },
    timeEstimate: { type: String, default: "25 mins" },

    status: {
      type: String,
      enum: [
        "available",
        "accepted",
        "heading_pickup",
        "reached_pickup",
        "picked_up",
        "out_for_delivery",
        "delivered",
      ],
      default: "available",
    },

    earning: {
      type: Number,
      default: 50,
    },

    proofNote: { type: String, default: "" },
    proofPhoto: { type: String, default: "" },
    deliveredAt: { type: Date, default: null },

    walletCredited: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Delivery", deliverySchema);
