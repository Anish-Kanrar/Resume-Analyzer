/**
 * Auth Controller
 * Handles user registration, login, and profile operations
 */

const Joi = require('joi');
const User = require('../models/user.model');
const { generateToken } = require('../middleware/auth.middleware');
const { asyncHandler, AppError } = require('../middleware/error.middleware');

// ─── Validation Schemas ───────────────────────────────────────────────────────

const signupSchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

// ─── Controllers ──────────────────────────────────────────────────────────────

/**
 * POST /api/auth/signup
 * Register a new user
 */
const signup = asyncHandler(async (req, res) => {
  const { error, value } = signupSchema.validate(req.body);
  if (error) throw new AppError(error.details[0].message, 400);

  const { name, email, password } = value;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) throw new AppError('An account with this email already exists.', 409);

  // Create user
  const user = await User.create({ name, email, password });
  const token = generateToken(user._id);

  res.status(201).json({
    message: 'Account created successfully!',
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      plan: user.plan,
      analysisCount: user.analysisCount,
      createdAt: user.createdAt,
    },
  });
});

/**
 * POST /api/auth/login
 * Authenticate user and return JWT
 */
const login = asyncHandler(async (req, res) => {
  const { error, value } = loginSchema.validate(req.body);
  if (error) throw new AppError(error.details[0].message, 400);

  const { email, password } = value;

  // Find user with password
  const user = await User.findOne({ email }).select('+password');
  if (!user) throw new AppError('Invalid email or password.', 401);

  // Verify password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw new AppError('Invalid email or password.', 401);

  // Update last login
  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const token = generateToken(user._id);

  res.status(200).json({
    message: 'Login successful!',
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      plan: user.plan,
      analysisCount: user.analysisCount,
      lastLogin: user.lastLogin,
    },
  });
});

/**
 * GET /api/auth/me
 * Get current authenticated user
 */
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  res.status(200).json({ user: user.toSafeObject() });
});

module.exports = { signup, login, getMe };
