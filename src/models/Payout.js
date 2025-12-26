import mongoose from "mongoose";

const payoutSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    amount: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: ["requested", "paid"],
      default: "requested",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Payout", payoutSchema);
