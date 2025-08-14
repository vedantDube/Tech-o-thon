# Real-Time Blood Shortage Alert and Donor Mobilization System

A comprehensive web platform that connects hospitals, blood banks, and donors through real-time emergency blood donation alerts. The system uses geolocation matching to identify eligible donors and provides instant notifications via SMS, email, and web push notifications.

## 🩸 Features

### Core Functionality

- **Real-Time Emergency Alerts**: Instant notifications when blood is critically needed
- **Geolocation Matching**: Find eligible donors within optimal radius using MongoDB geospatial queries
- **Multi-Channel Notifications**: SMS, email, and web push notifications
- **Role-Based Access Control**: Separate dashboards for donors, hospitals, blood banks, and admins
- **Blood Inventory Management**: Track blood stock levels and automatic critical alerts
- **Donor Eligibility Logic**: Automated checks for donation eligibility based on health and donation history

### User Roles

- **Donors**: Receive alerts, respond to requests, track donation history
- **Hospitals**: Create emergency alerts, manage inventory, track donor responses
- **Blood Banks**: Coordinate blood supply, share inventory data
- **Administrators**: System oversight, user management, analytics

### Technical Features

- **Real-Time Communication**: Socket.io for instant updates
- **Geospatial Queries**: MongoDB 2dsphere indexing for location-based matching
- **Security**: JWT authentication, rate limiting, input validation
- **Responsive Design**: Mobile-first approach with Material-UI components
- **Scalable Architecture**: Microservices-ready design

## 🏗️ Architecture

### Backend (Node.js + Express)

```
server/
├── models/           # MongoDB schemas (User, Hospital, Alert)
├── routes/           # API endpoints
├── services/         # Business logic (notifications, alerts)
├── middleware/       # Authentication, error handling
└── server.js         # Main server file
```

### Frontend (React + Material-UI)

```
client/
├── src/
│   ├── components/   # Reusable UI components
│   ├── pages/        # Page components
│   ├── contexts/     # React contexts (Auth, Socket)
│   └── services/     # API calls
```

### Database Models

- **User**: Donors, hospital staff with geolocation and eligibility data
- **Hospital**: Hospital/blood bank information with inventory tracking
- **Alert**: Emergency blood requests with geospatial coordinates

## 🚀 Quick Start

### Prerequisites

- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Installation

1. **Clone and install dependencies**

   ```bash
   git clone <repository-url>
   cd Tech-o-thon
   npm run install-deps
   ```

2. **Set up environment variables**

   ```bash
   cp server/.env.example server/.env
   # Edit server/.env with your configuration
   ```

3. **Configure environment**
   Update `server/.env` with:

   - MongoDB connection string
   - JWT secret key
   - Email service credentials (Gmail/SMTP)
   - Twilio SMS credentials
   - Web push VAPID keys
   - Google Maps API key (optional)

4. **Start the application**

   ```bash
   npm run dev
   ```

   This will start:

   - Backend server on http://localhost:5000
   - Frontend React app on http://localhost:3000

## ⚙️ Configuration

### Required Environment Variables

Create `server/.env` with the following:

```bash
# Database
MONGODB_URI=mongodb://localhost:27017/blood_donation

# Authentication
JWT_SECRET=your_secure_jwt_secret_key
JWT_EXPIRE=7d

# Server Configuration
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000

# Email Service (Gmail example)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# SMS Service (Twilio)
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone_number

# Web Push Notifications
VAPID_PUBLIC_KEY=your_vapid_public_key
VAPID_PRIVATE_KEY=your_vapid_private_key
VAPID_EMAIL=your_email@example.com

# Optional: Google Maps for enhanced geolocation
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
```

## 📱 Usage

### For Donors

1. Register with personal details and blood type
2. Set notification preferences and location
3. Receive real-time alerts for matching blood requests
4. Respond to alerts with availability and estimated arrival
5. Track donation history and eligibility status

### For Hospitals

1. Register hospital/blood bank with location data
2. Create emergency blood shortage alerts
3. Monitor donor responses in real-time
4. Manage blood inventory levels
5. Coordinate with other hospitals for blood sharing

### For Administrators

1. Oversee system operations and user management
2. Monitor urgent alerts across all hospitals
3. Generate reports and analytics
4. Manage hospital verifications

## 🔧 Development

### Database Setup

The application uses MongoDB with geospatial indexing:

```javascript
// User location index for proximity queries
db.users.createIndex({ location: "2dsphere" });

// Hospital location index
db.hospitals.createIndex({ location: "2dsphere" });

// Alert location index
db.alerts.createIndex({ location: "2dsphere" });
```

### API Endpoints

#### Authentication

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

#### Alerts

- `GET /api/alerts` - Get alerts with filtering
- `POST /api/alerts` - Create emergency alert
- `POST /api/alerts/:id/respond` - Donor response to alert
- `PUT /api/alerts/:id/status` - Update alert status

#### Users & Hospitals

- `GET /api/users/donors/nearby` - Find nearby eligible donors
- `GET /api/hospitals` - Get hospitals with location filtering
- `GET /api/hospitals/:id/inventory` - Get blood inventory

### Real-Time Events

Socket.io events for real-time communication:

- `blood-shortage-alert` - New emergency alert
- `donor-response` - Donor response to hospital
- `alert-updated` - Alert status changes
- `inventory-alert` - Critical inventory levels

## 🔒 Security Features

- JWT-based authentication with secure token handling
- Role-based access control (RBAC)
- Input validation using Joi schemas
- Rate limiting to prevent abuse
- Helmet.js for security headers
- MongoDB injection protection
- CORS configuration for cross-origin requests

## 🌐 Geolocation Features

The system uses MongoDB's geospatial capabilities:

- 2dsphere indexing for Earth-like sphere calculations
- Proximity queries to find donors within specified radius
- Coordinates stored as [longitude, latitude] format
- Distance calculations in meters/kilometers
- Support for various geospatial query operations

## 📊 Blood Type Compatibility

The system handles blood type compatibility automatically:

- Universal donors (O-) can donate to all types
- Type-specific compatibility matrix implemented
- Automatic filtering of compatible donors for alerts
- Emergency protocols for rare blood types

## 🚨 Emergency Features

- Critical, high, medium, low urgency levels
- Automatic alert expiration (24h for critical, 72h for others)
- Escalation procedures for unfulfilled requests
- Emergency contact protocols
- Integration capabilities with hospital systems

## 🔄 Future Enhancements

- Mobile app development (React Native)
- Integration with government blood bank databases
- AI-powered demand prediction
- Blockchain for donation tracking and verification
- IoT integration for real-time inventory monitoring
- Advanced analytics and reporting dashboard
- Multi-language support
- Voice-based alert notifications

## 📝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:

- Create an issue in the GitHub repository
- Contact the development team
- Check the documentation wiki

## 🏆 Acknowledgments

- Built for humanitarian purposes to save lives
- Inspired by real-world blood shortage challenges
- Thanks to the open-source community for tools and libraries
- Special thanks to hospitals and blood donation organizations for insights

---

**Built with ❤️ for saving lives through technology**
