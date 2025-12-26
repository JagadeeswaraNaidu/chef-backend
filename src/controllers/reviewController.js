import Review from "../models/Review.js";
import Order from "../models/Order.js";
import HomeMakerProfile from "../models/HomeMakerProfile.js";

// Add review (Customer)
export const addReview = async (req, res) => {
  try {
    const { orderId, rating, comment } = req.body;

    const order = await Order.findOne({
      _id: orderId,
      customer: req.user._id,
      status: "completed",
    });

    if (!order) {
      return res.status(400).json({
        success: false,
        message: "Order not completed or invalid",
      });
    }

    const review = await Review.create({
      customer: req.user._id,
      homemaker: order.homemaker,
      order: orderId,
      rating,
      comment,
    });

    // Update homemaker rating
    const reviews = await Review.find({ homemaker: order.homemaker });
    const avgRating =
      reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    await HomeMakerProfile.findOneAndUpdate(
      { user: order.homemaker },
      { rating: avgRating }
    );

    res.status(201).json({
      success: true,
      message: "Review added",
      review,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get reviews for homemaker
export const getHomeMakerReviews = async (req, res) => {
  try {
    const reviews = await Review.find({
      homemaker: req.params.homemakerId,
    }).populate("customer", "name");

    res.json({
      success: true,
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
