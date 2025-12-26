import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import testRoleRoutes from "./routes/testRoleRoutes.js";
import homemakerRoutes from "./routes/homemakerRoutes.js";
import dishRoutes from "./routes/dishRoutes.js";
import marketplaceRoutes from "./routes/marketplaceRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import deliveryRoutes from "./routes/deliveryRoutes.js";
import walletRoutes from "./routes/walletRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import errorHandler from "./middleware/errorMiddleware.js";
dotenv.config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Connect to DB
connectDB();
//error handling middleware
app.use(errorHandler);
// Basic test route
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/homemakers", homemakerRoutes);
app.use("/api/test-role", testRoleRoutes);
app.use("/api/dishes", dishRoutes);
app.use("/api/marketplace", marketplaceRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/deliveries", deliveryRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/notifications", notificationRoutes);




app.get("/", (req, res) => {
  res.send("HomeMadeConnect Backend API is working 👍");
});

export default app;
