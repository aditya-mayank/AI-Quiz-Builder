const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Helper: generate a signed JWT and set it as an HTTP-only cookie
const sendTokenResponse = (user, statusCode, res) => {
  const token = jwt.sign(
    { id: user._id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );

  const cookieOptions = {
    httpOnly: true,                               // JS in the browser cannot read this cookie
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,             // 7 days in milliseconds
  };

  res
    .status(statusCode)
    .cookie('token', token, cookieOptions)
    .json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
      },
    });
};

// @desc   Register a new user
// @route  POST /api/auth/register
// @access Public
const register = async (req, res, next) => {
  try {
    const { name, username, email, password } = req.body;

    // Basic input validation
    if (!name || !username || !email || !password) {
      return res.status(400).json({ error: 'Please provide name, username, email, and password.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }
    const passwordRules = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-={}|;:,.<>?]).{8,}$/;
    if (!passwordRules.test(password)) {
      return res.status(400).json({
        error: 'Password must include an uppercase letter, a lowercase letter, a number, and a special character.',
      });
    }

    // Check for duplicates before attempting to save
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      const field = existingUser.email === email ? 'email' : 'username';
      return res.status(409).json({ error: `That ${field} is already taken.` });
    }

    // Create the user — the pre-save hook in User.js will hash the password
    const user = await User.create({ name, username, email, passwordHash: password });

    sendTokenResponse(user, 201, res);
  } catch (error) {
    next(error);
  }
};

// @desc   Login existing user
// @route  POST /api/auth/login
// @access Public
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Please provide email and password.' });
    }

    // Must explicitly select passwordHash since it has select:false in the schema
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    sendTokenResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

// @desc   Get current logged-in user
// @route  GET /api/auth/me
// @access Private (requires verifyToken middleware)
const getMe = async (req, res, next) => {
  try {
    // req.user is attached by verifyToken middleware
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

// @desc   Logout — clear the cookie
// @route  POST /api/auth/logout
// @access Private
const logout = (req, res) => {
  res
    .cookie('token', '', {
      httpOnly: true,
      expires: new Date(0), // Immediately expire the cookie
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    })
    .status(200)
    .json({ success: true, message: 'Logged out successfully.' });
};

module.exports = { register, login, getMe, logout };
