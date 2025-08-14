const nodemailer = require("nodemailer");
const twilio = require("twilio");
const webpush = require("web-push");

class NotificationService {
  constructor() {
    this.io = null;
    this.emailTransporter = null;
    this.twilioClient = null;
    this.initialize();
  }

  initialize(io = null) {
    if (io) {
      this.io = io;
    }

    // Initialize email transporter
    if (
      process.env.EMAIL_HOST &&
      process.env.EMAIL_USER &&
      process.env.EMAIL_PASS
    ) {
      try {
        this.emailTransporter = nodemailer.createTransport({
          host: process.env.EMAIL_HOST,
          port: process.env.EMAIL_PORT || 587,
          secure: false,
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
          },
        });
      } catch (error) {
        console.warn("Email transporter initialization failed:", error.message);
      }
    }

    // Initialize Twilio
    if (
      process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_ACCOUNT_SID.startsWith("AC")
    ) {
      try {
        this.twilioClient = twilio(
          process.env.TWILIO_ACCOUNT_SID,
          process.env.TWILIO_AUTH_TOKEN
        );
      } catch (error) {
        console.warn("Twilio initialization failed:", error.message);
      }
    }

    // Initialize Web Push (disabled for demo)
    /*
    if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
      try {
        webpush.setVapidDetails(
          process.env.VAPID_EMAIL || "mailto:admin@blooddonation.com",
          process.env.VAPID_PUBLIC_KEY,
          process.env.VAPID_PRIVATE_KEY
        );
      } catch (error) {
        console.warn("Web Push initialization failed:", error.message);
      }
    }
    */
  }

  async sendBloodShortageAlert(alert, eligibleDonors) {
    const notificationStats = {
      totalSent: 0,
      emailsSent: 0,
      smsSent: 0,
      pushSent: 0,
    };

    const hospitalName = alert.hospitalId.name;
    const bloodType = alert.bloodType;
    const urgency = alert.urgencyLevel;
    const unitsRequired = alert.unitsRequired;

    // Create message content
    const subject = `🩸 Urgent: ${bloodType} Blood Needed - ${hospitalName}`;
    const message = `
URGENT BLOOD DONATION REQUEST

Hospital: ${hospitalName}
Blood Type Needed: ${bloodType}
Units Required: ${unitsRequired}
Urgency Level: ${urgency.toUpperCase()}
Reason: ${alert.reason}

Your blood can save lives! Please respond if you can donate.

Location: ${alert.hospitalId.location.address.street}, ${
      alert.hospitalId.location.address.city
    }
Contact: ${alert.hospitalId.contact.phone}

Respond through the app or call the hospital directly.
    `.trim();

    const shortMessage = `🩸 URGENT: ${hospitalName} needs ${unitsRequired} units of ${bloodType} blood. ${urgency.toUpperCase()} priority. Can you help save a life? Open app to respond.`;

    // Send notifications to all eligible donors
    const notificationPromises = eligibleDonors.map(async (donor) => {
      const donorNotifications = [];

      try {
        // Email notification
        if (donor.preferences.emailNotifications && this.emailTransporter) {
          donorNotifications.push(
            this.sendEmail(donor.email, subject, message)
          );
        }

        // SMS notification
        if (donor.preferences.smsNotifications && this.twilioClient) {
          donorNotifications.push(this.sendSMS(donor.phone, shortMessage));
        }

        // Push notification
        if (donor.preferences.pushNotifications && donor.pushSubscription) {
          donorNotifications.push(
            this.sendPushNotification(donor.pushSubscription, {
              title: subject,
              body: shortMessage,
              data: {
                alertId: alert._id.toString(),
                hospitalId: alert.hospitalId._id.toString(),
                bloodType: bloodType,
                urgency: urgency,
              },
            })
          );
        }

        // Real-time notification via Socket.io
        if (this.io) {
          this.io.to(`donor-${donor._id}`).emit("blood-shortage-alert", {
            alert: {
              id: alert._id,
              hospitalName: hospitalName,
              bloodType: bloodType,
              urgencyLevel: urgency,
              unitsRequired: unitsRequired,
              reason: alert.reason,
              expiresAt: alert.expiresAt,
            },
          });
        }

        const results = await Promise.allSettled(donorNotifications);

        // Count successful notifications
        results.forEach((result, index) => {
          if (result.status === "fulfilled") {
            if (index === 0 && donor.preferences.emailNotifications)
              notificationStats.emailsSent++;
            if (index === 1 && donor.preferences.smsNotifications)
              notificationStats.smsSent++;
            if (index === 2 && donor.preferences.pushNotifications)
              notificationStats.pushSent++;
          }
        });

        notificationStats.totalSent++;
      } catch (error) {
        console.error(
          `Error sending notifications to donor ${donor._id}:`,
          error
        );
      }
    });

    await Promise.allSettled(notificationPromises);

    return notificationStats;
  }

  async sendEmail(to, subject, text) {
    if (!this.emailTransporter) {
      throw new Error("Email service not configured");
    }

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: to,
      subject: subject,
      text: text,
      html: this.generateEmailHTML(subject, text),
    };

    return await this.emailTransporter.sendMail(mailOptions);
  }

  async sendSMS(to, message) {
    if (!this.twilioClient) {
      throw new Error("SMS service not configured");
    }

    // Ensure phone number is in international format
    const phoneNumber = to.startsWith("+") ? to : `+91${to}`;

    return await this.twilioClient.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phoneNumber,
    });
  }

  async sendPushNotification(subscription, payload) {
    if (!process.env.VAPID_PUBLIC_KEY) {
      throw new Error("Push notification service not configured");
    }

    const notificationPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      icon: "/icons/blood-drop.png",
      badge: "/icons/blood-drop-badge.png",
      data: payload.data,
      actions: [
        {
          action: "respond",
          title: "Respond Now",
        },
        {
          action: "view",
          title: "View Details",
        },
      ],
    });

    return await webpush.sendNotification(subscription, notificationPayload);
  }

  generateEmailHTML(subject, text) {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${subject}</title>
    <style>
        body { 
            font-family: Arial, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            background-color: #f4f4f4; 
            margin: 0; 
            padding: 20px; 
        }
        .container { 
            max-width: 600px; 
            margin: 0 auto; 
            background: white; 
            padding: 30px; 
            border-radius: 10px; 
            box-shadow: 0 0 10px rgba(0,0,0,0.1); 
        }
        .header { 
            background: #dc3545; 
            color: white; 
            padding: 20px; 
            text-align: center; 
            border-radius: 10px 10px 0 0; 
            margin: -30px -30px 30px -30px; 
        }
        .urgent { 
            background: #fff3cd; 
            border: 1px solid #ffeaa7; 
            padding: 15px; 
            border-radius: 5px; 
            margin: 20px 0; 
        }
        .button { 
            display: inline-block; 
            background: #28a745; 
            color: white; 
            padding: 12px 30px; 
            text-decoration: none; 
            border-radius: 5px; 
            margin: 20px 0; 
        }
        .footer { 
            text-align: center; 
            font-size: 12px; 
            color: #666; 
            margin-top: 30px; 
            padding-top: 20px; 
            border-top: 1px solid #eee; 
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🩸 Blood Donation Emergency Alert</h1>
        </div>
        
        <div class="urgent">
            <strong>⚠️ URGENT BLOOD NEEDED</strong>
        </div>
        
        <pre style="white-space: pre-wrap; font-family: Arial, sans-serif;">${text}</pre>
        
        <div style="text-align: center;">
            <a href="${
              process.env.CLIENT_URL || "http://localhost:3000"
            }/alerts" class="button">
                Open Blood Donation App
            </a>
        </div>
        
        <div class="footer">
            <p>Thank you for being a registered blood donor. Your generosity saves lives!</p>
            <p>If you no longer wish to receive these alerts, please update your preferences in the app.</p>
        </div>
    </div>
</body>
</html>
    `;
  }

  async sendDonationConfirmation(donor, alert, hospital) {
    const subject = `✅ Donation Confirmed - ${hospital.name}`;
    const message = `
Dear ${donor.fullName},

Thank you for confirming your blood donation!

Donation Details:
- Hospital: ${hospital.name}
- Blood Type: ${alert.bloodType}
- Date: ${new Date().toLocaleDateString()}
- Address: ${hospital.location.address.street}, ${
      hospital.location.address.city
    }
- Contact: ${hospital.contact.phone}

Please arrive at your estimated time and bring a valid ID.

Important reminders:
- Eat a good meal before donating
- Stay hydrated
- Get adequate rest
- Avoid alcohol 24 hours before donation

Thank you for saving lives!

Best regards,
Blood Donation Platform Team
    `;

    const notifications = [];

    if (donor.preferences.emailNotifications && this.emailTransporter) {
      notifications.push(this.sendEmail(donor.email, subject, message));
    }

    if (donor.preferences.smsNotifications && this.twilioClient) {
      const shortMsg = `✅ Donation confirmed at ${hospital.name}. Address: ${hospital.location.address.street}. Contact: ${hospital.contact.phone}. Thank you for saving lives!`;
      notifications.push(this.sendSMS(donor.phone, shortMsg));
    }

    await Promise.allSettled(notifications);
  }

  async sendInventoryAlert(hospital, criticalBloodTypes) {
    const subject = `📊 Blood Inventory Alert - ${hospital.name}`;
    const criticalList = criticalBloodTypes
      .map(
        (bt) =>
          `${bt.bloodType}: ${bt.currentStock} units (Critical level: ${bt.criticalLevel})`
      )
      .join("\n");

    const message = `
BLOOD INVENTORY ALERT

Hospital: ${hospital.name}

Critical Blood Type Levels:
${criticalList}

Please consider creating donation alerts for critically low blood types.

Monitor your inventory regularly to ensure adequate blood supply.
    `;

    // Send to hospital administrators
    if (this.io) {
      this.io.to(`hospital-${hospital._id}`).emit("inventory-alert", {
        hospital: hospital.name,
        criticalBloodTypes: criticalBloodTypes,
      });
    }

    return { success: true, message: "Inventory alert sent" };
  }
}

module.exports = NotificationService;
