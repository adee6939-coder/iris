const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// Mock database - replace with PostgreSQL/MongoDB
let users = {};
let creators = {};
let subscriptions = {};
let content = {};

// Middleware
const authenticateToken = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if(!token) return res.sendStatus(401);
  
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if(err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// AUTH ROUTES
app.post('/api/auth/signup', async (req, res) => {
  const { email, password, name, userType } = req.body;
  
  if(users[email]) {
    return res.status(400).json({ error: 'User already exists' });
  }
  
  const hashedPassword = await bcrypt.hash(password, 10);
  const userId = Date.now().toString();
  
  users[email] = {
    id: userId,
    email,
    password: hashedPassword,
    name,
    userType, // 'fan' or 'creator'
    createdAt: new Date()
  };
  
  const token = jwt.sign({ userId, email }, JWT_SECRET);
  res.json({ token, userId, userType });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  
  const user = users[email];
  if(!user) return res.status(400).json({ error: 'User not found' });
  
  const validPassword = await bcrypt.compare(password, user.password);
  if(!validPassword) return res.status(400).json({ error: 'Invalid password' });
  
  const token = jwt.sign({ userId: user.id, email }, JWT_SECRET);
  res.json({ token, userId: user.id, userType: user.userType });
});

// CREATOR ROUTES
app.get('/api/creators', (req, res) => {
  res.json(Object.values(creators));
});

app.get('/api/creators/:id', (req, res) => {
  const creator = creators[req.params.id];
  if(!creator) return res.status(404).json({ error: 'Creator not found' });
  res.json(creator);
});

app.post('/api/creators/profile', authenticateToken, (req, res) => {
  const { bio, tiers, bankAccount } = req.body;
  
  creators[req.user.userId] = {
    id: req.user.userId,
    email: req.user.email,
    name: users[req.user.email].name,
    bio,
    tiers, // [{ name, price, description }]
    bankAccount,
    earnings: 0,
    subscribers: 0,
    createdAt: new Date()
  };
  
  res.json({ success: true, creator: creators[req.user.userId] });
});

// CONTENT ROUTES
app.post('/api/content', authenticateToken, (req, res) => {
  const { title, description, visibility, minTier, media } = req.body;
  
  const contentId = Date.now().toString();
  content[contentId] = {
    id: contentId,
    creatorId: req.user.userId,
    title,
    description,
    visibility,
    minTier,
    media,
    likes: 0,
    comments: [],
    createdAt: new Date()
  };
  
  res.json({ success: true, contentId, content: content[contentId] });
});

app.get('/api/content/:creatorId', (req, res) => {
  const creatorContent = Object.values(content).filter(
    c => c.creatorId === req.params.creatorId && c.visibility === 'public'
  );
  res.json(creatorContent);
});

// SUBSCRIPTION ROUTES
app.post('/api/subscriptions/create-payment-intent', authenticateToken, async (req, res) => {
  const { creatorId, tierId, amount } = req.body;
  
  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'usd',
      metadata: { creatorId, userId: req.user.userId, tierId }
    });
    
    res.json({ clientSecret: paymentIntent.client_secret });
  } catch(error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/subscriptions/confirm', authenticateToken, (req, res) => {
  const { creatorId, tierId, amount } = req.body;
  
  const subscriptionId = Date.now().toString();
  subscriptions[subscriptionId] = {
    id: subscriptionId,
    userId: req.user.userId,
    creatorId,
    tierId,
    amount,
    status: 'active',
    renewalDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    createdAt: new Date()
  };
  
  // Add earnings to creator
  if(creators[creatorId]) {
    creators[creatorId].earnings += amount * 0.8; // 80% to creator, 20% platform fee
    creators[creatorId].subscribers++;
  }
  
  res.json({ success: true, subscription: subscriptions[subscriptionId] });
});

app.get('/api/subscriptions', authenticateToken, (req, res) => {
  const userSubs = Object.values(subscriptions).filter(
    s => s.userId === req.user.userId
  );
  res.json(userSubs);
});

// DASHBOARD ROUTES
app.get('/api/dashboard/stats', authenticateToken, (req, res) => {
  const creator = creators[req.user.userId];
  if(!creator) return res.status(404).json({ error: 'Creator profile not found' });
  
  res.json({
    earnings: creator.earnings,
    subscribers: creator.subscribers,
    growth: 24,
    revenue: Object.values(subscriptions)
      .filter(s => s.creatorId === req.user.userId)
      .reduce((sum, s) => sum + s.amount, 0)
  });
});

// MESSAGE ROUTES
app.post('/api/messages', authenticateToken, (req, res) => {
  const { recipientId, content } = req.body;
  
  res.json({
    success: true,
    message: {
      id: Date.now().toString(),
      senderId: req.user.userId,
      recipientId,
      content,
      createdAt: new Date()
    }
  });
});

// WITHDRAWAL ROUTES
app.post('/api/withdrawals', authenticateToken, async (req, res) => {
  const { amount, bankAccount } = req.body;
  const creator = creators[req.user.userId];
  
  if(!creator || creator.earnings < amount) {
    return res.status(400).json({ error: 'Insufficient funds' });
  }
  
  try {
    // Use Stripe Connect for payouts
    const payout = await stripe.payouts.create({
      amount: Math.round(amount * 100),
      currency: 'usd',
      destination: bankAccount
    });
    
    creator.earnings -= amount;
    res.json({ success: true, payout });
  } catch(error) {
    res.status(400).json({ error: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server running' });
});

app.listen(PORT, () => {
  console.log(`✓ Server running on http://localhost:${PORT}`);
  console.log(`✓ API ready for creator platform`);
});

module.exports = app;
