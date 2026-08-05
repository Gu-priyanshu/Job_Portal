const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const JOBS_FILE = path.join(DATA_DIR, 'jobs.json');

// Ensure database directory and files exist
function initDB() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2), 'utf8');
  }

  if (!fs.existsSync(JOBS_FILE)) {
    // Seed initial jobs
    const initialJobs = [
      {
        id: "1",
        title: "Web Developer",
        company: "Google",
        salary: "$900-$1200/m",
        type: "fullTime",
        logo: "images/google.png",
        createdAt: new Date().toISOString()
      },
      {
        id: "2",
        title: "Freelancer",
        company: "Uber",
        salary: "$900-$1200/m",
        type: "freelancer",
        logo: "images/uber.png",
        createdAt: new Date().toISOString()
      },
      {
        id: "3",
        title: "Business Associate",
        company: "LinkedIn",
        salary: "$900-$1200/m",
        type: "partTime",
        logo: "images/linkedin.png",
        createdAt: new Date().toISOString()
      },
      {
        id: "4",
        title: "Digital Marketing",
        company: "Facebook",
        salary: "$900-$1200/m",
        type: "fullTime",
        logo: "images/facebook.png",
        createdAt: new Date().toISOString()
      },
      {
        id: "5",
        title: "User Experience",
        company: "Yahoo",
        salary: "$900-$1200/m",
        type: "partTime",
        logo: "images/yahoo.png",
        createdAt: new Date().toISOString()
      }
    ];
    fs.writeFileSync(JOBS_FILE, JSON.stringify(initialJobs, null, 2), 'utf8');
  }
}

// Initialize database paths
initDB();

// Read operations helper
function readJSON(filePath) {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
    return [];
  }
}

// Write operations helper
function writeJSON(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err);
    return false;
  }
}

const db = {
  // Users Database
  getUsers: () => readJSON(USERS_FILE),
  
  createUser: (user) => {
    const users = db.getUsers();
    const newUser = {
      id: Date.now().toString(),
      fullname: user.fullname,
      email: user.email,
      username: user.username,
      password: user.password, // hashed password
      createdAt: new Date().toISOString()
    };
    users.push(newUser);
    writeJSON(USERS_FILE, users);
    return newUser;
  },

  findUserByUsername: (username) => {
    const users = db.getUsers();
    return users.find(u => u.username.toLowerCase() === username.toLowerCase());
  },

  findUserByEmail: (email) => {
    const users = db.getUsers();
    return users.find(u => u.email.toLowerCase() === email.toLowerCase());
  },

  // Jobs Database
  getJobs: () => readJSON(JOBS_FILE),

  createJob: (jobData, username) => {
    const jobs = db.getJobs();
    const newJob = {
      id: Date.now().toString(),
      title: jobData.title,
      company: jobData.company,
      salary: jobData.salary || "$900-$1200/m",
      type: jobData.type, // fullTime, partTime, freelancer
      logo: jobData.logo || "images/google.png", // fallback logo
      postedBy: username,
      createdAt: new Date().toISOString()
    };
    jobs.unshift(newJob); // Put new jobs at the top
    writeJSON(JOBS_FILE, jobs);
    return newJob;
  }
};

module.exports = db;
