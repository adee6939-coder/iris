# VAULT - Creator Platform Setup & Deployment Guide

## 🚀 Quick Start (5 Minutes)

### Prerequisites
- Node.js 16+
- PostgreSQL or MongoDB
- Stripe Account (free)
- Cloudinary Account (free)
- Git

### 1. Local Development Setup

```bash
# Clone repository
git clone <your-repo>
cd vault

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Add your keys to .env
nano .env
```

### 2. Stripe Setup (CRITICAL - This is how you earn money!)

1. Go to https://dashboard.stripe.com
2. Sign up (free)
3. Get your keys:
   - Publishable Key: pk_test_...
   - Secret Key: sk_test_...
   - Webhook Secret: whsec_...
4. Add to .env:
```
STRIPE_SECRET_KEY=sk_test_xxxxx
STRIPE_PUBLISHABLE_KEY=pk_test_xxxxx
```

### 3. Database Setup

**Option A: PostgreSQL (Recommended)**

```bash
# Install PostgreSQL
# macOS: brew install postgresql
# Ubuntu: sudo apt-get install postgresql
# Windows: https://www.postgresql.org/download/windows/

# Start PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE vault_db;

# Run schema
psql -U postgres -d vault_db -f database.sql
```

**Option B: MongoDB (Cloud)**

```bash
# Go to https://www.mongodb.com/cloud/atlas
# Create free cluster
# Get connection string
# Add to .env: MONGODB_URI=mongodb+srv://...
```

### 4. Start Server

```bash
# Development
npm run dev

# Production
npm start

# Test API
curl http://localhost:5000/api/health
```

---

## 📱 Frontend Setup

The widget I created is ready to use. To connect it with your backend:

1. Replace API endpoints in widget
2. Add Stripe.js library
3. Implement authentication flow

### Example API Integration:

```javascript
// Login
const login = async (email, password) => {
  const response = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const { token } = await response.json();
  localStorage.setItem('token', token);
};

// Get Creator Dashboard
const getDashboard = async () => {
  const token = localStorage.getItem('token');
  const response = await fetch('http://localhost:5000/api/dashboard/stats', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return response.json();
};

// Process Subscription Payment
const subscribe = async (creatorId, tierId, amount) => {
  const token = localStorage.getItem('token');
  const response = await fetch('http://localhost:5000/api/subscriptions/create-payment-intent', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ creatorId, tierId, amount })
  });
  const { clientSecret } = await response.json();
  // Use Stripe.js to handle payment with clientSecret
};
```

---

## 💰 How You Make Money

### Revenue Model:
- Creators set subscription prices: $3.99 - $99.99/month
- You keep 80%, Vault platform keeps 20%
- Instant payouts to bank account

### Example:
- 100 subscribers × $9.99/month
- Monthly revenue: $999.90
- You earn: $799.92/month
- Annual: $9,599.04+

### Real Earnings Potential:
- Fitness Creator: $5,000 - $50,000/month
- Music Producer: $2,000 - $20,000/month
- Digital Artist: $3,000 - $30,000/month
- Tech Educator: $4,000 - $40,000/month

---

## 📦 Deployment

### Option 1: Heroku (Easiest, Free)

```bash
# Install Heroku CLI
brew tap heroku/brew && brew install heroku

# Login
heroku login

# Create app
heroku create your-app-name

# Set environment variables
heroku config:set STRIPE_SECRET_KEY=sk_test_...
heroku config:set JWT_SECRET=your-secret-key
heroku config:set DATABASE_URL=your-postgres-url

# Deploy
git push heroku main

# View logs
heroku logs --tail
```

### Option 2: Railway (Free + Paid)

```bash
# Go to https://railway.app
# Connect GitHub
# Select repository
# Add environment variables
# Deploy automatically on push
```

### Option 3: DigitalOcean (Recommended for Scale)

```bash
# Create droplet ($5-20/month)
# SSH into server
ssh root@your-ip

# Install Node & PostgreSQL
apt update && apt install nodejs npm postgresql

# Clone repo
git clone <your-repo>
cd vault

# Install & run
npm install
npm start

# Use PM2 for restart on crash
npm install -g pm2
pm2 start server.js
pm2 startup
pm2 save
```

### Option 4: AWS (Scale to millions)

- EC2 for app
- RDS for database
- S3 for file storage
- CloudFront for CDN
- Lambda for webhooks

---

## 🔐 Security Checklist

- [ ] Change JWT_SECRET to random 32-char string
- [ ] Use HTTPS everywhere
- [ ] Add rate limiting
- [ ] Validate all inputs
- [ ] Use CORS whitelist
- [ ] Implement CSRF protection
- [ ] Add API key rotation
- [ ] Enable 2FA for admin

### Add Rate Limiting:

```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});

app.use(limiter);
```

---

## 📊 Key Metrics to Track

```javascript
// Dashboard Analytics
{
  totalEarnings: 12450.50,
  activeSubscribers: 342,
  monthlyRecurringRevenue: 3420,
  churnRate: 2.5,
  averageSubscriptionValue: 9.99,
  newSubscribersThisMonth: 45,
  contentPostsThisMonth: 23,
  topPerformingContent: "Fitness Tutorial #5"
}
```

---

## 🛠️ Advanced Features to Add

### Phase 1 (Month 1):
- [ ] Email notifications
- [ ] User profiles
- [ ] Content categories
- [ ] Search functionality

### Phase 2 (Month 2):
- [ ] Real-time messaging (Socket.io)
- [ ] Video streaming
- [ ] Analytics dashboard
- [ ] Referral program

### Phase 3 (Month 3):
- [ ] Live streaming
- [ ] Community features
- [ ] API for third-party apps
- [ ] Mobile app
- [ ] NFT integration

---

## 📧 Email Setup (SendGrid)

```javascript
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'SendGrid',
  auth: {
    user: 'apikey',
    pass: process.env.SENDGRID_API_KEY
  }
});

const sendWelcomeEmail = (email, name) => {
  transporter.sendMail({
    from: 'hello@vault.com',
    to: email,
    subject: 'Welcome to Vault!',
    html: `<h1>Welcome ${name}!</h1><p>Start earning today...</p>`
  });
};
```

---

## 🐛 Troubleshooting

### Port 5000 already in use
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9
```

### Database connection error
```bash
# Check PostgreSQL is running
psql -U postgres

# Check credentials in .env match actual database
```

### Stripe webhook not working
- Check webhook URL in Stripe dashboard
- Verify webhook secret in .env
- Ensure public HTTPS endpoint

### CORS errors
```javascript
// Update CORS in server.js
app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true
}));
```

---

## 💡 Pro Tips to Maximize Earnings

1. **Content Quality**: Post 3-5 exclusive posts/week
2. **Pricing Strategy**: Start at $4.99, test $9.99, $24.99 tiers
3. **Community**: Engage with subscribers 30 mins/day
4. **Marketing**: Share free content on Instagram, TikTok (link to Vault)
5. **Consistency**: Same posting schedule weekly
6. **Exclusive Value**: Give 5x more value than free content
7. **Upsell**: Premium tier for 1-on-1, merchandise, etc.

---

## 📚 Useful Resources

- Stripe Docs: https://stripe.com/docs
- Node.js Best Practices: https://nodejs.org/en/docs/guides/
- Express.js: https://expressjs.com/
- PostgreSQL: https://www.postgresql.org/docs/
- JWT: https://jwt.io/

---

## Support & Community

- GitHub Issues: Report bugs
- Documentation: Full API docs in /docs
- Discord: Join creator community
- Email: support@vault.com

---

## License

MIT - Use for personal or commercial projects

---

**Ready to start earning? Deploy now and launch your creator platform!** 🚀
