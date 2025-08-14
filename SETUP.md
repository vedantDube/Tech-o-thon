# Blood Donation Platform Setup Guide

## Prerequisites

### 1. MongoDB Installation

**Option A: MongoDB Community Server (Local)**
1. Download MongoDB Community Server from: https://www.mongodb.com/try/download/community
2. Install MongoDB following the installer instructions
3. Start MongoDB service:
   ```bash
   net start MongoDB
   ```

**Option B: MongoDB Atlas (Cloud - Recommended for Demo)**
1. Go to https://cloud.mongodb.com
2. Create a free account
3. Create a new cluster
4. Get your connection string
5. Update `MONGODB_URI` in `server/.env` file

### 2. Environment Setup

1. **Server Environment Variables**
   Copy `server/.env.example` to `server/.env` and update:
   ```env
   MONGODB_URI=mongodb://localhost:27017/blood_donation
   # OR for MongoDB Atlas:
   # MONGODB_URI=mongodb+srv://username:password@cluster0.xyz.mongodb.net/blood_donation
   
   JWT_SECRET=your_secure_jwt_secret
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=your_app_password
   TWILIO_ACCOUNT_SID=your_twilio_sid
   TWILIO_AUTH_TOKEN=your_twilio_token
   VAPID_EMAIL=mailto:your_email@domain.com
   VAPID_PUBLIC_KEY=your_vapid_public_key
   VAPID_PRIVATE_KEY=your_vapid_private_key
   ```

## Installation & Running

1. **Install Dependencies**
   ```bash
   # Install root dependencies
   npm install
   
   # Install server dependencies
   cd server && npm install
   
   # Install client dependencies
   cd ../client && npm install
   ```

2. **Start the Application**
   ```bash
   # From root directory
   npm run dev
   ```
   
   This will start:
   - Backend server on http://localhost:5000
   - Frontend React app on http://localhost:3000

## Database Setup

The application will automatically:
- Connect to MongoDB
- Create required collections
- Set up geospatial indexes for location-based queries

## Features

- **Real-time Blood Shortage Alerts**
- **Geolocation-based Donor Matching**
- **Hospital Dashboard with Inventory Management**
- **Multi-channel Notifications (Email, SMS, Push)**
- **Role-based Access Control**
- **Interactive Maps with Hospital Locations**

## API Documentation

Once running, visit http://localhost:5000/api/health to verify the server is working.

### Available Endpoints:
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/users/profile` - User profile
- `POST /api/alerts` - Create blood shortage alert
- `GET /api/hospitals` - Get nearby hospitals
- `POST /api/donations` - Record donation

## Troubleshooting

### MongoDB Connection Issues
1. Ensure MongoDB service is running
2. Check connection string in `.env`
3. Verify network connectivity for Atlas

### Port Already in Use
```bash
# Kill processes using ports 3000 and 5000
taskkill /f /im node.exe
# Or change ports in package.json and .env
```

### Email/SMS Not Working
1. Update email credentials in `.env`
2. For Gmail, use App Passwords instead of regular password
3. Configure Twilio credentials for SMS functionality

## Demo Credentials

For testing, you can create accounts with:
- Role: Donor or Hospital Staff
- Blood Types: A+, A-, B+, B-, AB+, AB-, O+, O-
- Location: Use "Get Current Location" or enter manually
