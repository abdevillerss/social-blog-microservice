const logger = require('../utils/logger');
const { validation, validationlogin } = require('../utils/validation');
const generateToken = require('../utils/generatetoken');
const User = require('../models/user');
const RefreshToken = require('../models/refreshtoken');

// ---------------- REGISTER ----------------
const registerUser = async (req, res) => {
  try {
    const { error } = validation(req.body);
    if (error) {
      logger.warn("Validation Error: %s", error.details[0].message);
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const { username, email, password } = req.body;
    let user = await User.findOne({ $or: [{ email }, { username }] });
    if (user) {
      logger.warn("User already exists");
      return res.status(409).json({
        success: false,
        message: "User with this email or username already exists",
      });
    }

    user = new User({ username, email, password });
    await user.save();
    logger.info("User registered successfully: %s", user._id);

    // FIX 1: Added 'await' to wait for the promise to resolve.
    // FIX 2: Corrected variable names to camelCase (accessToken, refreshToken) to match what generateToken returns.
    const { accessToken, refreshToken } = await generateToken(user);

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      accessToken, // FIX 3: Use the correct variable name here.
      refreshToken, // FIX 3: Use the correct variable name here.
    });
  } catch (error) {
    logger.error("Internal server error: %o", error);
    return res.status(500).json({
      success: false,
      message: "An internal server error occurred.",
    });
  }
};

// ---------------- LOGIN ----------------
const loginUser = async (req, res) => {
  logger.info("Login endpoint reached");
  try {
    const { error } = validationlogin(req.body);
    if (error) {
      logger.warn("Validation Error: %s", error.details[0].message);
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      logger.warn("User does not exist");
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const isValidPassword = await user.comparePassword(password);
    if (!isValidPassword) {
      logger.warn("Wrong password");
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // FIX 1: Added 'await' to wait for the promise to resolve.
    // FIX 2: Corrected variable names to camelCase (accessToken, refreshToken).
    const { accessToken, refreshToken } = await generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      accessToken,  // FIX 3: Use the correct variable name here.
      refreshToken, // FIX 3: Use the correct variable name here.
      userId: user._id,
    });
  } catch (error) {
    logger.error("Internal server error: %o", error);
    return res.status(500).json({
      success: false,
      message: "An internal server error occurred.",
    });
  }
};

// ---------------- REFRESH TOKEN ----------------
const refreshToken = async (req, res) => {
  // ... (This function also needs to be corrected)
  try {
    // ... (Your existing validation logic is good)

    const user = await User.findById(storedToken.user);
    // ...

    // FIX 1 & 2: Apply the same fix here for await and variable case.
    const { accessToken, refreshToken } = await generateToken(user);

    // Delete old token
    await RefreshToken.deleteOne({ _id: storedToken._id });

    return res.json({
      success: true,
      accessToken, // FIX 3: Use the correct variable name here.
      refreshToken, // FIX 3: Use the correct variable name here.
    });
  } catch (error) {
    // ...
  }
};

// ---------------- LOGOUT ----------------
const logout = async (req, res) => {
    // ... (Your logout logic looks correct)
};

module.exports = { registerUser, loginUser, refreshToken, logout };