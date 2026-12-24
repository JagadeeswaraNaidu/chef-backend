import Review from "../models/Review.js";
import Order from "../models/Order.js";
import HomeMakerProfile from "../models/HomeMakerProfile.js";
import { createNotification } from "../utils/notify.js";
import { isValidObjectId } from "../validations/commonValidation.js";

const buildReviewSummary = (reviews) => {
  const total = reviews.length;
  const averageRating =
    total > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1))
      : 0;

  const distribution = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((r) => r.rating === stars).length;
    const percentage = total > 0 ? Math.round((count / total) * 100) : 0;
    return { stars, count, percentage };
  });

  return { averageRating, totalReviews: total, distribution };
};

// Add review (Customer)
export const addReview = async (req, res) => {
  try {
    const { orderId, rating, comment = "" } = req.body;

    if (!orderId || !isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: "Valid orderId is required" });
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be an integer between 1 and 5",
      });
    }

    const order = await Order.findOne({
      _id: orderId,
      customer: req.user._id,
      status: "completed",
    });

    if (!order) {
      return res.status(400).json({
        success: false,
        message: "Only completed orders can be reviewed",
      });
    }

    const existing = await Review.findOne({ order: orderId });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "You have already reviewed this order",
      });
    }

    const review = await Review.create({
      customer: req.user._id,
      homemaker: order.homemaker,
      order: orderId,
      rating: numericRating,
      comment: String(comment).trim(),
    });

    // Update homemaker average rating
    const reviews = await Review.find({ homemaker: order.homemaker });
    const avgRating =
      reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    await HomeMakerProfile.findOneAndUpdate(
      { user: order.homemaker },
      { rating: Number(avgRating.toFixed(1)) }
    );

    await createNotification({
      user: order.homemaker,
      type: "review",
      title: "New Customer Review",
      message: `${req.user.name} left a ${numericRating}-star review!`,
      link: "/homemaker/reviews",
    });

    res.status(201).json({
      success: true,
      message: "Review added successfully",
      review,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get reviews for logged-in homemaker
export const getMyReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ homemaker: req.user._id })
      .populate("customer", "name avatar")
      .sort({ createdAt: -1 });

    const summary = buildReviewSummary(reviews);

    res.json({
      success: true,
      count: reviews.length,
      summary,
      reviews,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Public: get reviews for homemaker
export const getHomeMakerReviews = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.homemakerId)) {
      return res.status(400).json({ success: false, message: "Invalid homemaker ID" });
    }

    const reviews = await Review.find({
      homemaker: req.params.homemakerId,
    })
      .populate("customer", "name avatar")
      .sort({ createdAt: -1 });

    const summary = buildReviewSummary(reviews);

    res.json({
      success: true,
      count: reviews.length,
      summary,
      reviews,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Check review for a specific order
export const getOrderReview = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.orderId)) {
      return res.status(400).json({ success: false, message: "Invalid order ID" });
    }

    const review = await Review.findOne({ order: req.params.orderId }).populate(
      "customer",
      "name avatar"
    );

    res.json({
      success: true,
      review: review || null,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
