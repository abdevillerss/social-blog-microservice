const express = require('express');

// FIX: Import all functions in one line using destructuring
const {
  registerUser,
  loginUser,
  refreshToken,
  logout
} = require('../controllers/identity-controller');

const router = express.Router();

// Now, each of these variables correctly holds its corresponding function
router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/refresh', refreshToken);
router.post('/logout', logout);

module.exports = router;