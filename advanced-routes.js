// Advanced Creator Routes & Features
// Add these to your server.js for expanded functionality

// ==================== ANALYTICS ====================

app.get('/api/analytics/dashboard', authenticateToken, (req, res) => {
  // Get creator's complete analytics
  const creator = creators[req.user.userId];
  if(!creator) return res.status(404).json({ error: 'Creator not found' });

  const creatorContent = Object.values(content).filter(c => c.creatorId === req.user.userId);
  const creatorSubs = Object.values(subscriptions).filter(s => s.creatorId === req.user.userId);

  const analytics = {
    revenue: {
      total: creator.earnings,
      thisMonth: creatorSubs.filter(s => {
        const now = new Date();
        return s.createdAt.getMonth() === now.getMonth();
      }).reduce((sum, s) => sum + s.amount, 0),
      thisYear: creatorSubs.reduce((sum, s) => sum + s.amount, 0)
    },
    subscribers: {
      total: creator.subscribers,
      active: creatorSubs.filter(s => s.status === 'active').length,
      new: creatorSubs.filter(s => {
        const now = new Date();
        const thirtyDaysAgo = new Date(now - 30*24*60*60*1000);
        return new Date(s.createdAt) > thirtyDaysAgo;
      }).length,
      churnRate: 2.5 // Example: 2.5% monthly
    },
    content: {
      total: creatorContent.length,
      thisMonth: creatorContent.filter(c => {
        const now = new Date();
        return c.createdAt.getMonth() === now.getMonth();
      }).length,
      topPost: creatorContent.sort((a, b) => b.likes - a.likes)[0],
      avgEngagement: creatorContent.reduce((sum, c) => sum + c.likes, 0) / creatorContent.length
    },
    growth: {
      subscribersGrowth: 12, // 12% last 30 days
      revenueGrowth: 24, // 24% last 30 days
      engagementTrend: 'up'
    }
  };

  res.json(analytics);
});

app.get('/api/analytics/content/:contentId', authenticateToken, (req, res) => {
  const post = content[req.params.contentId];
  if(!post || post.creatorId !== req.user.userId) {
    return res.status(403).json({ error: 'Access denied' });
  }

  res.json({
    id: post.id,
    title: post.title,
    stats: {
      views: 1250,
      likes: post.likes || 0,
      comments: post.comments?.length || 0,
      shares: 45,
      saves: 230,
      engagement_rate: 12.5
    },
    viewsByDay: [120, 240, 350, 410, 520, 480, 340],
    trafficSources: {
      direct: 45,
      search: 25,
      social: 20,
      email: 10
    }
  });
});

// ==================== NOTIFICATIONS ====================

let notifications = {};

app.post('/api/notifications/subscribe', authenticateToken, (req, res) => {
  // For push notifications (use web-push library)
  const { subscription } = req.body;
  
  notifications[req.user.userId] = subscription;
  res.json({ success: true });
});

app.get('/api/notifications', authenticateToken, (req, res) => {
  // Get user's notifications
  const userNotifications = [
    {
      id: 1,
      type: 'subscription',
      title: 'New subscriber!',
      message: 'Sarah just subscribed to your Premium tier',
      timestamp: new Date(),
      read: false
    },
    {
      id: 2,
      type: 'message',
      title: 'New message from Jordan',
      message: 'Love your latest tutorial!',
      timestamp: new Date(Date.now() - 3600000),
      read: false
    },
    {
      id: 3,
      type: 'payment',
      title: 'Payment received',
      message: '+$120 from 12 new subscriptions',
      timestamp: new Date(Date.now() - 86400000),
      read: true
    }
  ];

  res.json(userNotifications);
});

app.put('/api/notifications/:id/read', authenticateToken, (req, res) => {
  res.json({ success: true });
});

// ==================== MESSAGING ====================

let messages = [];

app.post('/api/chat', authenticateToken, (req, res) => {
  const { recipientId, message } = req.body;

  const msg = {
    id: messages.length + 1,
    senderId: req.user.userId,
    recipientId,
    message,
    timestamp: new Date(),
    read: false
  };

  messages.push(msg);
  res.json(msg);
});

app.get('/api/chat/:userId', authenticateToken, (req, res) => {
  const userMessages = messages.filter(m => 
    (m.senderId === req.user.userId && m.recipientId === req.params.userId) ||
    (m.senderId === req.params.userId && m.recipientId === req.user.userId)
  );

  res.json(userMessages);
});

app.get('/api/chat/conversations/list', authenticateToken, (req, res) => {
  // Get list of conversations
  const conversations = [
    { userId: 'u1', name: 'Jordan', avatar: 'J', lastMessage: 'Thanks for the content!', timestamp: new Date() },
    { userId: 'u2', name: 'Sarah', avatar: 'S', lastMessage: 'Can you do more tutorials?', timestamp: new Date(Date.now() - 3600000) },
    { userId: 'u3', name: 'Mike', avatar: 'M', lastMessage: 'Great work', timestamp: new Date(Date.now() - 86400000) }
  ];

  res.json(conversations);
});

// ==================== CONTENT MANAGEMENT ====================

app.get('/api/content/drafts', authenticateToken, (req, res) => {
  // Get creator's draft posts
  const drafts = Object.values(content).filter(c => c.creatorId === req.user.userId && c.status === 'draft');
  res.json(drafts);
});

app.put('/api/content/:id/schedule', authenticateToken, (req, res) => {
  const { scheduledFor } = req.body;
  const post = content[req.params.id];

  if(!post || post.creatorId !== req.user.userId) {
    return res.status(403).json({ error: 'Access denied' });
  }

  post.scheduledFor = scheduledFor;
  post.status = 'scheduled';

  res.json({ success: true, post });
});

app.delete('/api/content/:id', authenticateToken, (req, res) => {
  const post = content[req.params.id];

  if(!post || post.creatorId !== req.user.userId) {
    return res.status(403).json({ error: 'Access denied' });
  }

  delete content[req.params.id];
  res.json({ success: true });
});

// ==================== SUBSCRIPTION TIER MANAGEMENT ====================

app.post('/api/tiers', authenticateToken, (req, res) => {
  const { name, price, description, features } = req.body;
  const creator = creators[req.user.userId];

  if(!creator) return res.status(404).json({ error: 'Creator not found' });

  const tierId = Date.now().toString();
  if(!creator.tiers) creator.tiers = {};

  creator.tiers[tierId] = {
    id: tierId,
    name,
    price,
    description,
    features
  };

  res.json({ success: true, tier: creator.tiers[tierId] });
});

app.put('/api/tiers/:id', authenticateToken, (req, res) => {
  const creator = creators[req.user.userId];
  if(!creator || !creator.tiers || !creator.tiers[req.params.id]) {
    return res.status(404).json({ error: 'Tier not found' });
  }

  Object.assign(creator.tiers[req.params.id], req.body);
  res.json({ success: true, tier: creator.tiers[req.params.id] });
});

// ==================== SEARCH & DISCOVERY ====================

app.get('/api/search', (req, res) => {
  const { q } = req.query;

  const results = {
    creators: Object.values(creators).filter(c => c.name.toLowerCase().includes(q.toLowerCase())),
    content: Object.values(content).filter(c => c.title.toLowerCase().includes(q.toLowerCase()) && c.visibility === 'public')
  };

  res.json(results);
});

app.get('/api/trending', (req, res) => {
  const trending = Object.values(content)
    .filter(c => c.visibility === 'public')
    .sort((a, b) => b.likes - a.likes)
    .slice(0, 10);

  res.json(trending);
});

app.get('/api/categories/:category', (req, res) => {
  // Get creators by category (fitness, music, art, etc.)
  const creators_by_category = Object.values(creators).filter(
    c => c.category === req.params.category
  );

  res.json(creators_by_category);
});

// ==================== REFERRAL & AFFILIATE ====================

app.post('/api/referral/generate', authenticateToken, (req, res) => {
  const referralCode = Math.random().toString(36).substring(2, 8).toUpperCase();

  res.json({
    code: referralCode,
    url: `https://vault.com?ref=${referralCode}`,
    earnings: 0,
    conversions: 0
  });
});

app.get('/api/referral/stats', authenticateToken, (req, res) => {
  res.json({
    code: 'ABC123',
    clicks: 450,
    conversions: 23,
    earnings: 2300 // 23 conversions × $100 average
  });
});

// ==================== TIPS & DONATIONS ====================

app.post('/api/tips', authenticateToken, async (req, res) => {
  const { creatorId, amount, message } = req.body;

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'usd',
      metadata: { creatorId, type: 'tip', userId: req.user.userId }
    });

    res.json({ clientSecret: paymentIntent.client_secret });
  } catch(error) {
    res.status(400).json({ error: error.message });
  }
});

// ==================== FILE UPLOAD ====================

const multer = require('multer');
const cloudinary = require('cloudinary').v2;

const upload = multer({ storage: multer.memoryStorage() });

app.post('/api/upload', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    const result = await cloudinary.uploader.upload_stream({
      folder: `vault/${req.user.userId}`,
      resource_type: 'auto'
    }, (error, result) => {
      if(error) return res.status(400).json({ error: error.message });
      res.json({ url: result.secure_url, publicId: result.public_id });
    }).end(req.file.buffer);
  } catch(error) {
    res.status(400).json({ error: error.message });
  }
});

// ==================== LEADERBOARD ====================

app.get('/api/leaderboard', (req, res) => {
  const leaderboard = Object.values(creators)
    .sort((a, b) => b.earnings - a.earnings)
    .map((c, index) => ({
      rank: index + 1,
      name: c.name,
      earnings: c.earnings,
      subscribers: c.subscribers
    }))
    .slice(0, 100);

  res.json(leaderboard);
});

// ==================== SUPPORT TICKET SYSTEM ====================

let supportTickets = {};

app.post('/api/support/ticket', authenticateToken, (req, res) => {
  const { subject, description } = req.body;

  const ticketId = Date.now().toString();
  supportTickets[ticketId] = {
    id: ticketId,
    userId: req.user.userId,
    subject,
    description,
    status: 'open',
    createdAt: new Date()
  };

  res.json({ success: true, ticketId });
});

module.exports = app;
