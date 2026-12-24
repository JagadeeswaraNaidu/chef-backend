import { signupService, loginService } from "../services/authService.js";

export const signup = async (req, res) => {
  try {
    const user = await signupService(req.body);

    return res.status(201).json({
      success: true,
      message: "Signup successful",
      user,
    });
  } catch (err) {
    const isDuplicate = err.message?.includes("already registered");
    return res.status(isDuplicate ? 409 : 400).json({
      success: false,
      message: err.message,
    });
  }
};

export const login = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({
        success: false,
        message: "Email/phone and password are required",
      });
    }

    const user = await loginService(identifier, password);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user,
    });
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: err.message,
    });
  }
};
