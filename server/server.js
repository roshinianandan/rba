import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import jwt, { decode } from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library"; // Google OAuth

const app = express();
app.use(cors());
app.use(express.json());

const SECRET = "jwtsecret";
const DB_URI = "mongodb://localhost:27017/roleDb";
const PORT = 4000;
const GOOGLE_CLIENT_ID =
  "1046051196224-lk48tmedod6djanelt7in2su4fe8j4sb.apps.googleusercontent.com";

mongoose
  .connect(DB_URI)
  .then(() => console.log("MongoDb connected.."))
  .catch((err) => console.log(err));

const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

const User = mongoose.model(
  "User",
  new mongoose.Schema({
    name: String,
    email: {
      type: String,
      unique: true,
    },
    password: String,
    role: {
      type: String,
      default: "user",
    },
    googleId: {
      type: String,
    },
  }),
  "users",
);

const makeToken = (user) => {
  return jwt.sign({ id: user._id, role: user.role }, SECRET, {
    expiresIn: "1hr",
  });
};

app.post("/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password)
      return res.status(404).json({ message: "All fields are required..." });

    const existing = await User.findOne({ email });

    if (existing)
      return res.status(400).json({ message: "Email already registered..." });

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || "user",
    });

    res.status(201).json({ message: "User created successfully...", user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: "User not found..." });
    }

    console.log("USER ROLE FROM DB:", user.role);
    const check = bcrypt.compare(password, user.password);

    if (!check) return res.status(400).json({ message: "Wrong password..." });

    const token = makeToken(user);

    res.status(200).json({
      message: "Login successfull...",
      token,
      role: user.role,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const verifyToken = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer "))
    return res.status(404).json({ message: "Token not found..." });

  const token = header.split(" ")[1];
  try {
    const decode = jwt.verify(token, SECRET);
    console.log("TOKEN DATA:", decode);
    req.user = decode; //Login user data request {id, role};
    next();
  } catch (err) {
    res.status(401).json({ message: "Invalid Token" });
  }
};

const isAdmin = (req, res, next) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin only" });
  next();
};

app.get("/profile", verifyToken, (req, res) => {
  res.json({ message: "User API Access", user: req.user });
});

app.get("/admin", verifyToken, isAdmin, (req, res) => {
  res.json({ message: "Admin API Access", user: req.user });
});

app.post("/auth/google", async (req, res) => {
  try {
    // Get Google ID Token from frontend
    const { id_token } = req.body;
    if (!id_token) return res.status(400).json({ message: "No Google token" });

    // Verify token with Google
    const ticket = await googleClient.verifyIdToken({
      idToken: id_token,
      audience: GOOGLE_CLIENT_ID,
    });

    // Get user details from Google
    const payload = ticket.getPayload();
    const email = payload.email;
    const name = payload.name;
    const googleId = payload.sub; // Unique Google ID

    // Check if user already exists
    let user = await User.findOne({ email });
    // If not, create new user
    if (!user) {
      user = await User.create({
        name,
        email,
        password: "", // No password for Google users
        googleId,
      });
    }

    // Create our own JWT
    const token = makeToken(user);

    // Send JWT to frontend
    res.json({ token });
  } catch (err) {
    res.status(400).json({ message: "Google login failed" });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
