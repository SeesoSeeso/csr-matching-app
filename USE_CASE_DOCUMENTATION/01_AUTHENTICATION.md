# Authentication & Authorization Use Cases

## Overview
This document covers all authentication and authorization functionality in the CSR Volunteer Matching System, including user registration, login, JWT token management, and role-based access control.

---

## Use Case 1.1: User Registration

### Description
Allows new users to create accounts with email, password, name, and assigned role.

### Backend Implementation

#### Controller: `authController.js`
```javascript
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function generateToken(id) {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// POST /api/auth/register
// public
async function registerUser(req, res) {
  try {
    const { name, email, password, role } = req.body;

    // basic validation
    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Please include name, email, and password'
      });
    }

    const alreadyExists = await User.findOne({ email });
    if (alreadyExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({ name, email, password, role });

    return res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
}
```

**File Location**: `backend/controllers/authController.js`

**Key Features**:
- Email uniqueness validation
- Automatic password hashing (via Mongoose pre-save hook)
- JWT token generation upon successful registration
- Input validation for required fields

---

## Use Case 1.2: User Login

### Description
Authenticates users with email and password, returns JWT token if credentials are valid.

### Backend Implementation

#### Controller: `authController.js`
```javascript
// POST /api/auth/login
// public
async function loginUser(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Please provide email and password'
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      console.log(`Login attempt failed: User not found for email ${email}`);
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const passwordMatch = await user.matchPassword(password);
    if (!passwordMatch) {
      console.log(`Login attempt failed: Invalid password for email ${email}`);
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.status === 'suspended') {
      console.log(`Login attempt blocked: Suspended account for email ${email}`);
      return res.status(403).json({
        message: 'Your account has been suspended. Please contact admin.'
      });
    }

    console.log(`Login successful: ${user.email} (${user.role})`);
    return res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id)
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({
      message: 'Server error during login',
      error: err.message
    });
  }
}
```

**File Location**: `backend/controllers/authController.js`

**Key Features**:
- Password comparison using bcrypt
- Account suspension check
- Security logging for failed attempts
- JWT token generation on success
- Generic error messages to prevent user enumeration

---

## Use Case 1.3: Get Current User Profile

### Description
Retrieves the authenticated user's profile information.

### Backend Implementation

#### Controller: `authController.js`
```javascript
// GET /api/auth/me
// private (requires authentication)
async function getMe(req, res) {
  return res.json(req.user);
}
```

**File Location**: `backend/controllers/authController.js`

**Key Features**:
- Returns user object from `req.user` (populated by middleware)
- Requires valid JWT token
- Password field excluded by middleware

---

## Use Case 1.4: JWT Authentication Middleware

### Description
Protects routes by validating JWT tokens and attaching user data to requests.

### Backend Implementation

#### Middleware: `authMiddleware.js`
```javascript
const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function protect(req, res, next) {
  let token;
  if (req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) {
    return res.status(401).json({ message: 'No token, not authorized' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token invalid' });
  }
}
```

**File Location**: `backend/middleware/authMiddleware.js`

**Key Features**:
- Extracts token from Authorization header
- Verifies token signature and expiration
- Attaches user object to request
- Excludes password from user object

---

## Use Case 1.5: Role-Based Access Control

### Description
Restricts access to routes based on user roles.

### Backend Implementation

#### Middleware: `authMiddleware.js`
```javascript
// Middleware to restrict access to specific roles
function restrictTo(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Not authenticated' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'You do not have permission to perform this action'
      });
    }

    next();
  };
}

module.exports = { protect, restrictTo };
```

**File Location**: `backend/middleware/authMiddleware.js`

**Usage Example**:
```javascript
// Only CSR_REP can assign tasks
router.post(
  '/tasks/:id/assign',
  protect,
  restrictTo('CSR_REP'),
  assignTaskToVolunteer
);

// Only USER_ADMIN and PLATFORM_ADMIN can manage users
router.put(
  '/users/:id/suspend',
  protect,
  restrictTo('USER_ADMIN', 'PLATFORM_ADMIN'),
  suspendUser
);
```

**Key Features**:
- Flexible role checking (supports multiple roles)
- Returns appropriate HTTP status codes (401 vs 403)
- Works in conjunction with `protect` middleware

---

## Use Case 1.6: User Model & Password Hashing

### Description
User data model with automatic password hashing and comparison methods.

### Backend Implementation

#### Model: `User.js`
```javascript
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: [
      'PIN',
      'CSR_REP',
      'ADMIN',
      'CORPORATE_VOLUNTEER',
      'USER_ADMIN',
      'PLATFORM_ADMIN'
    ],
    default: 'PIN'
  },
  // Corporate Volunteer specific fields
  skills: { type: [String], default: [] },
  availability: { type: [String], default: [] },
  profileCompleted: { type: Boolean, default: false },
  // CSR Rep specific fields
  company: { type: String },
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending'
  },
  // Additional user fields
  lastLogin: { type: Date },
  status: {
    type: String,
    enum: ['active', 'suspended'],
    default: 'active'
  }
}, { timestamps: true });

// Hash password before save
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Helper to compare passwords at login
userSchema.methods.matchPassword = async function(enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
```

**File Location**: `backend/models/User.js`

**Key Features**:
- Automatic password hashing using bcrypt (salt rounds: 10)
- Email normalization (lowercase, trimmed)
- Multiple user roles supported
- Role-specific fields (skills for volunteers, company for CSR reps)
- Account status tracking
- Password comparison method for authentication

---

## Frontend Implementation

### Use Case 1.7: Authentication Service

#### Service: `authService.js`
```javascript
import API from './api';

export async function loginUser(email, password) {
  const res = await API.post('/auth/login', { email, password });
  return res.data;
}

export async function registerUser(name, email, password, role='PIN') {
  const res = await API.post('/auth/register', {
    name,
    email,
    password,
    role
  });
  return res.data;
}
```

**File Location**: `frontend/src/services/authService.js`

**Key Features**:
- Axios-based API calls
- Returns user data and JWT token
- Default role parameter for registration

---

### Use Case 1.8: Authentication Context

#### Context: `AuthContext.js`
```javascript
import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  // Load user from localStorage on mount
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  const getAuthHeader = () => {
    return user ? { Authorization: `Bearer ${user.token}` } : {};
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, getAuthHeader }}>
      {children}
    </AuthContext.Provider>
  );
}
```

**File Location**: `frontend/src/context/AuthContext.js`

**Key Features**:
- Persistent authentication state using localStorage
- Centralized auth state management
- Helper function for Authorization headers
- Automatic token loading on app mount

---

## API Endpoints Summary

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Register new user |
| POST | `/api/auth/login` | Public | Login user |
| GET | `/api/auth/me` | Private | Get current user profile |

---

## Security Considerations

1. **Password Security**
   - Passwords hashed with bcrypt (10 salt rounds)
   - Passwords never returned in API responses
   - Generic error messages prevent user enumeration

2. **JWT Security**
   - 7-day token expiration
   - Tokens signed with secret key
   - Bearer token authentication scheme

3. **Account Security**
   - Suspended accounts cannot log in
   - Login attempts are logged
   - Email uniqueness enforced at database level

4. **Role-Based Security**
   - Middleware enforces role restrictions
   - Proper 401 (unauthorized) vs 403 (forbidden) responses
   - Multiple roles can access same endpoint when needed

---

## Testing Credentials

For development/testing purposes:
```javascript
// Admin Account
{
  email: "admin@example.com",
  password: "admin123",
  role: "ADMIN"
}

// Corporate Volunteer Account
{
  email: "volunteer@example.com",
  password: "volunteer123",
  role: "CORPORATE_VOLUNTEER"
}

// CSR Representative Account
{
  email: "csr@example.com",
  password: "csr123",
  role: "CSR_REP"
}
```

---

**Document Version**: 1.0
**Last Updated**: January 2025
