const express = require('express');
const router = express.Router();
const { 
  register, 
  login, 
  refreshToken, 
  getProfile, 
  updateProfile, 
  changePassword, 
  logout, 
  verifyEmail 
} = require('../controllers/authController');
const { 
  authenticate, 
  verifyRefreshToken, 
  authRateLimit, 
  extractUserInfo 
} = require('../middleware/auth');

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
router.post('/register', authRateLimit(5, 15 * 60 * 1000), register);

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
router.post('/login', authRateLimit(10, 15 * 60 * 1000), login);

// @desc    Refresh access token
// @route   POST /api/auth/refresh
// @access  Public (requires refresh token)
router.post('/refresh', verifyRefreshToken, refreshToken);

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
router.post('/logout', authenticate, logout);

// @desc    Get current user profile
// @route   GET /api/auth/profile
// @access  Private
router.get('/profile', authenticate, extractUserInfo, getProfile);

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
router.put('/profile', authenticate, updateProfile);

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
router.put('/change-password', authenticate, authRateLimit(3, 60 * 60 * 1000), changePassword);

// @desc    Verify email address
// @route   GET /api/auth/verify/:token
// @access  Public
router.get('/verify/:token', verifyEmail);

// @desc    Request password reset (placeholder)
// @route   POST /api/auth/forgot-password
// @access  Public
router.post('/forgot-password', authRateLimit(3, 60 * 60 * 1000), (req, res) => {
  // TODO: Implement password reset functionality
  res.status(501).json({
    success: false,
    message: 'Password reset functionality not implemented yet',
    code: 'NOT_IMPLEMENTED'
  });
});

// @desc    Reset password (placeholder)
// @route   POST /api/auth/reset-password/:token
// @access  Public
router.post('/reset-password/:token', authRateLimit(3, 60 * 60 * 1000), (req, res) => {
  // TODO: Implement password reset functionality
  res.status(501).json({
    success: false,
    message: 'Password reset functionality not implemented yet',
    code: 'NOT_IMPLEMENTED'
  });
});

// @desc    Resend email verification (placeholder)
// @route   POST /api/auth/resend-verification
// @access  Private
router.post('/resend-verification', authenticate, (req, res) => {
  // TODO: Implement email verification resend functionality
  res.status(501).json({
    success: false,
    message: 'Email verification resend functionality not implemented yet',
    code: 'NOT_IMPLEMENTED'
  });
});

module.exports = router;
