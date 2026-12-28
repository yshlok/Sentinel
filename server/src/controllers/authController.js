import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';

function issueToken(user) {
  const secret = process.env.JWT_SECRET || env.jwtSecret;
  return jwt.sign(
    {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      team: user.team
    },
    secret,
    { expiresIn: '7d' }
  );
}

function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    team: user.team
  };
}

export async function login(req, res) {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  return res.json({
    token: issueToken(user),
    user: serializeUser(user)
  });
}

export async function register(req, res) {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const requestedRole = req.body.role === 'tech' ? 'tech' : 'ops';
  const team = requestedRole === 'tech' ? 'engineering' : 'operations';

  if (!name || !email || password.length < 6) {
    return res.status(400).json({ error: 'Name, valid email, and password (6+ chars) are required' });
  }

  const exists = await User.findOne({ email });
  if (exists) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash, role: requestedRole, team });

  return res.status(201).json({
    token: issueToken(user),
    user: serializeUser(user)
  });
}

export async function me(req, res) {
  return res.json({ user: req.user });
}
