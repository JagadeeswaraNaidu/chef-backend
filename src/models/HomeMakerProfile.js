import mongoose from "mongoose";

const dayScheduleSchema = new mongoose.Schema(
  {
    open: { type: Boolean, default: true },
    start: { type: String, default: "09:00" },
    end: { type: String, default: "21:00" },
  },
  { _id: false }
);

const defaultSchedule = () => ({
  monday: { open: true, start: "09:00", end: "21:00" },
  tuesday: { open: true, start: "09:00", end: "21:00" },
  wednesday: { open: true, start: "09:00", end: "21:00" },
  thursday: { open: true, start: "09:00", end: "21:00" },
  friday: { open: true, start: "09:00", end: "21:00" },
  saturday: { open: true, start: "10:00", end: "22:00" },
  sunday: { open: false, start: "10:00", end: "22:00" },
});

const homeMakerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    kitchenName: { type: String, required: true, trim: true },

    description: { type: String, default: "" },

    address: { type: String, default: "" },

    languages: { type: [String], default: ["English"] },

    isAvailable: {
      type: Boolean,
      default: true,
    },

    isPaused: {
      type: Boolean,
      default: false,
    },

    schedule: {
      monday: { type: dayScheduleSchema, default: () => ({ open: true, start: "09:00", end: "21:00" }) },
      tuesday: { type: dayScheduleSchema, default: () => ({ open: true, start: "09:00", end: "21:00" }) },
      wednesday: { type: dayScheduleSchema, default: () => ({ open: true, start: "09:00", end: "21:00" }) },
      thursday: { type: dayScheduleSchema, default: () => ({ open: true, start: "09:00", end: "21:00" }) },
      friday: { type: dayScheduleSchema, default: () => ({ open: true, start: "09:00", end: "21:00" }) },
      saturday: { type: dayScheduleSchema, default: () => ({ open: true, start: "10:00", end: "22:00" }) },
      sunday: { type: dayScheduleSchema, default: () => ({ open: false, start: "10:00", end: "22:00" }) },
    },

    rating: {
      type: Number,
      default: 0,
    },

    totalOrders: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export { defaultSchedule };
export default mongoose.model("HomeMakerProfile", homeMakerProfileSchema);
