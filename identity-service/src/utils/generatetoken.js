const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const refreshtokenSchema = require("../models/refreshtoken"); // make sure you import your model

const generateToken = async (user) => {
  // Generate Access Token
  const accessToken = jwt.sign(
    { userId: user._id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: "60m" } // correct option name
  );

  // Generate Refresh Token
  const refreshToken = crypto.randomBytes(40).toString("hex");

  // Expiry date for refresh token (5 days from now)
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 5); // fixed: should add, not multiply

  // Save refresh token in DB
  await refreshtokenSchema.create({
    token: refreshToken,
    user: user._id,
    expiresAt,
  });

  return { accessToken, refreshToken };
};

module.exports = generateToken;
