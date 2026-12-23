require("dotenv").config();

const express = require("express");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const bcrypt = require("bcryptjs");
const Database = require("better-sqlite3");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET;

if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
  console.error("Set SESSION_SECRET to a random value of at least 32 characters in .env");
  process.exit(1);
}

const db = new Database("users.sqlite");
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

app.use(helmet());
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

app.use(session({
  store: new SQLiteStore({ db: "sessions.sqlite", dir: __dirname }),
  name: "thiranex.sid",
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 1000 * 60 * 60
  }
}));

app.use(express.static(path.join(__dirname, "public")));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again after 15 minutes." }
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false
});

function validUsername(username) {
  return typeof username === "string" &&
    /^[a-zA-Z0-9_]{3,20}$/.test(username);
}

function validPassword(password) {
  return typeof password === "string" &&
    password.length >= 8 && password.length <= 72;
}

function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Please log in first." });
  }
  next();
}

app.post("/api/register", registerLimiter, async (req, res) => {
  const { username, password } = req.body;

  if (!validUsername(username)) {
    return res.status(400).json({
      message: "Username must be 3–20 characters and contain only letters, numbers, or underscores."
    });
  }
  if (!validPassword(password)) {
    return res.status(400).json({
      message: "Password must be at least 8 characters (maximum 72 characters)."
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const result = db.prepare(
      "INSERT INTO users (username, password_hash) VALUES (?, ?)"
    ).run(username, passwordHash);

    req.session.regenerate((err) => {
      if (err) return res.status(500).json({ message: "Could not start your session." });
      req.session.userId = Number(result.lastInsertRowid);
      req.session.username = username;
      res.status(201).json({ message: "Account created successfully.", username });
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({ message: "That username is already taken." });
    }
    console.error(error);
    res.status(500).json({ message: "Something went wrong. Please try again." });
  }
});

app.post("/api/login", loginLimiter, async (req, res) => {
  const { username, password } = req.body;

  if (!validUsername(username) || typeof password !== "string" || !password.length) {
    return res.status(400).json({ message: "Enter a valid username and password." });
  }

  const user = db.prepare(
    "SELECT id, username, password_hash FROM users WHERE username = ?"
  ).get(username);

  // Use the same response for an unknown username and an incorrect password.
  const passwordMatches = user
    ? await bcrypt.compare(password, user.password_hash)
    : false;

  if (!user || !passwordMatches) {
    return res.status(401).json({ message: "Incorrect username or password." });
  }

  req.session.regenerate((err) => {
    if (err) return res.status(500).json({ message: "Could not start your session." });
    req.session.userId = user.id;
    req.session.username = user.username;
    res.json({ message: "Login successful.", username: user.username });
  });
});

app.get("/api/me", requireLogin, (req, res) => {
  res.json({ username: req.session.username });
});

app.post("/api/logout", requireLogin, (req, res) => {
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ message: "Logout failed. Try again." });
    res.clearCookie("thiranex.sid", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production"
    });
    res.json({ message: "You have been logged out." });
  });
});

// Friendly JSON response for unexpected errors.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Internal server error." });
});

app.listen(PORT, () => {
  console.log(`Secure Login System running at http://localhost:${PORT}`);
});