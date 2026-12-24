import mongoose from "mongoose";

const timelineEventSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    time: { type: Date, default: Date.now },
    note: { type: String, default: "" },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    homemaker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    items: [
      {
        dish: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Dish",
          required: true,
        },
        name: { type: String, default: "" },
        quantity: { type: Number, required: true, min: 1 },
        price: { type: Number, required: true, min: 0 },
      },
    ],

    subtotal: { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 0 },
    platformFee: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },

    deliveryType: {
      type: String,
      enum: ["delivery", "pickup"],
      default: "delivery",
    },

    deliveryAddress: { type: String, default: "" },
    deliverySlot: { type: String, default: "ASAP (30-45 mins)" },
    notes: { type: String, default: "" },

    status: {
      type: String,
      enum: [
        "placed",
        "accepted",
        "cooking",
        "ready",
        "out_for_delivery",
        "completed",
        "cancelled",
      ],
      default: "placed",
    },

    timeline: {
      type: [timelineEventSchema],
      default: () => [{ status: "placed", time: new Date() }],
    },

    walletCredited: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);
