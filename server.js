require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const db = require('./db');
const auth = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'queen_job_portal_secret_key_987654321';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// --- API ROUTES ---

// @route   POST /api/auth/register
// @desc    Register a new user
app.post('/api/auth/register', async (req, res) => {
  const { fullname, email, username, password } = req.body;

  // Simple validation
  if (!fullname || !email || !username || !password) {
    return res.status(400).json({ success: false, message: 'Please enter all fields' });
  }

  try {
    // Check if user exists (by username or email)
    const existingUsername = db.findUserByUsername(username);
    if (existingUsername) {
      return res.status(400).json({ success: false, message: 'Username is already taken' });
    }

    const existingEmail = db.findUserByEmail(email);
    if (existingEmail) {
      return res.status(400).json({ success: false, message: 'Email is already registered' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Save user
    const newUser = db.createUser({
      fullname,
      email,
      username,
      password: hashedPassword
    });

    res.status(201).json({
      success: true,
      message: 'Registration successful! Redirecting to login...',
      user: {
        id: newUser.id,
        fullname: newUser.fullname,
        email: newUser.email,
        username: newUser.username
      }
    });

  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ success: false, message: 'Server error during registration' });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user and get token
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;

  // Simple validation
  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Please enter all fields' });
  }

  try {
    // Check for user
    const user = db.findUserByUsername(username);
    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid username or password' });
    }

    // Validate password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid username or password' });
    }

    // Sign Token
    const payload = {
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    };

    jwt.sign(
      payload,
      JWT_SECRET,
      { expiresIn: '7d' }, // token valid for 7 days
      (err, token) => {
        if (err) throw err;
        res.json({
          success: true,
          token,
          user: {
            id: user.id,
            fullname: user.fullname,
            email: user.email,
            username: user.username
          }
        });
      }
    );

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, message: 'Server error during login' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user details (via token)
app.get('/api/auth/me', auth, (req, res) => {
  try {
    const user = db.findUserByUsername(req.user.username);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        fullname: user.fullname,
        email: user.email,
        username: user.username
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error fetching user details' });
  }
});

// @route   GET /api/jobs
// @desc    Get jobs (with optional search and type filtering)
app.get('/api/jobs', (req, res) => {
  try {
    let jobs = db.getJobs();
    const { search, type } = req.query;

    // Filter by type
    if (type && type.toLowerCase() !== 'all') {
      jobs = jobs.filter(job => job.type.toLowerCase() === type.toLowerCase());
    }

    // Filter by search keyword
    if (search) {
      const query = search.toLowerCase().trim();
      jobs = jobs.filter(job => 
        job.title.toLowerCase().includes(query) || 
        job.company.toLowerCase().includes(query) ||
        job.type.toLowerCase().includes(query)
      );
    }

    res.json(jobs);
  } catch (err) {
    console.error('Error fetching jobs:', err);
    res.status(500).json({ success: false, message: 'Server error fetching jobs' });
  }
});

// @route   POST /api/jobs
// @desc    Post a new job (Protected)
app.post('/api/jobs', auth, (req, res) => {
  const { title, company, salary, type, logo } = req.body;

  // Simple validation
  if (!title || !company || !type) {
    return res.status(400).json({ success: false, message: 'Please enter title, company, and type' });
  }

  try {
    const newJob = db.createJob({
      title,
      company,
      salary,
      type,
      logo
    }, req.user.username);

    res.status(201).json({
      success: true,
      message: 'Job posted successfully!',
      job: newJob
    });

  } catch (err) {
    console.error('Error posting job:', err);
    res.status(500).json({ success: false, message: 'Server error posting job' });
  }
});

// Fallback routing for static page URLs (so page reloads work cleanly)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Open http://localhost:${PORT} in your browser`);
});
