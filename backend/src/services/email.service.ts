import nodemailer from 'nodemailer';

// Create reusable transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT || '587'),
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Verify transporter on startup
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ Email configuration error:', error);
  } else {
    console.log('✅ Email server is ready');
  }
});

export class EmailService {
  static async sendOTP(email: string, otp: string): Promise<void> {
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_FROM || 'AquaGuard <noreply@aquaguard.com>',
        to: email,
        subject: 'Your AquaGuard Login OTP',
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                body { 
                  font-family: Arial, sans-serif; 
                  background-color: #f4f4f4; 
                  padding: 20px; 
                  margin: 0;
                }
                .container { 
                  background: white; 
                  padding: 30px; 
                  border-radius: 10px; 
                  max-width: 500px; 
                  margin: 0 auto;
                  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                }
                .header { 
                  text-align: center; 
                  color: #0091ea; 
                  margin-bottom: 20px;
                }
                .otp { 
                  font-size: 48px; 
                  font-weight: bold; 
                  color: #0091ea; 
                  text-align: center; 
                  letter-spacing: 8px; 
                  margin: 30px 0;
                  padding: 20px;
                  background: #e6f7ff;
                  border-radius: 8px;
                }
                .footer { 
                  text-align: center; 
                  color: #666; 
                  font-size: 14px; 
                  margin-top: 30px;
                  padding-top: 20px;
                  border-top: 1px solid #eee;
                }
                .info {
                  background: #fff3cd;
                  border-left: 4px solid #ffc107;
                  padding: 12px;
                  margin: 20px 0;
                  border-radius: 4px;
                }
              </style>
            </head>
            <body>
              <div class="container">
                <h1 class="header">🌊 AquaGuard</h1>
                <p>Hello,</p>
                <p>Your One-Time Password (OTP) for login is:</p>
                <div class="otp">${otp}</div>
                <div class="info">
                  <strong>⏰ Valid for 5 minutes</strong>
                </div>
                <p>If you didn't request this OTP, please ignore this email.</p>
                <div class="footer">
                  <p><strong>Together, let's save every drop! 💧</strong></p>
                  <p style="color: #999; font-size: 12px;">
                    AquaGuard - Smart Water Leak Management System
                  </p>
                </div>
              </div>
            </body>
          </html>
        `,
        text: `Your AquaGuard OTP is: ${otp}\n\nThis OTP is valid for 5 minutes.\n\nIf you didn't request this, please ignore this email.`
      });

      console.log(`✅ OTP sent to ${email}`);
    } catch (error) {
      console.error('❌ Email sending failed:', error);
      throw new Error('Failed to send OTP email');
    }
  }

  static async sendWelcomeEmail(email: string, name: string): Promise<void> {
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_FROM || 'AquaGuard <noreply@aquaguard.com>',
        to: email,
        subject: 'Welcome to AquaGuard! 🌊',
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <style>
                body { 
                  font-family: Arial, sans-serif; 
                  background-color: #f4f4f4; 
                  padding: 20px; 
                  margin: 0;
                }
                .container { 
                  background: white; 
                  padding: 30px; 
                  border-radius: 10px; 
                  max-width: 500px; 
                  margin: 0 auto;
                  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                }
                .header { 
                  text-align: center; 
                  color: #0091ea; 
                  margin-bottom: 20px;
                }
                .button { 
                  background: #0091ea; 
                  color: white !important; 
                  padding: 12px 30px; 
                  text-decoration: none; 
                  border-radius: 5px; 
                  display: inline-block; 
                  margin: 20px 0;
                }
                ul {
                  line-height: 1.8;
                }
                .emoji {
                  font-size: 20px;
                }
              </style>
            </head>
            <body>
              <div class="container">
                <h1 class="header">🌊 Welcome to AquaGuard!</h1>
                <p>Hi <strong>${name}</strong>,</p>
                <p>Thank you for joining <strong>AquaGuard</strong> - India's first AI-powered water leak reporting platform!</p>
                
                <h3>What you can do now:</h3>
                <ul>
                  <li><span class="emoji">📸</span> Report water leaks in your area</li>
                  <li><span class="emoji">🏆</span> Earn points and badges</li>
                  <li><span class="emoji">📊</span> Track real-time impact</li>
                  <li><span class="emoji">🌍</span> Save water, save money!</li>
                </ul>

                <p style="text-align: center;">
                  <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}" class="button">
                    Start Reporting Leaks
                  </a>
                </p>

                <p style="text-align: center; margin-top: 30px;">
                  <strong>Every drop counts! 💧</strong>
                </p>

                <div style="text-align: center; color: #999; font-size: 12px; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee;">
                  <p>AquaGuard - Smart Water Leak Management</p>
                </div>
              </div>
            </body>
          </html>
        `,
        text: `Welcome to AquaGuard, ${name}!\n\nThank you for joining India's first AI-powered water leak reporting platform.\n\nYou can now:\n- Report water leaks\n- Earn points and badges\n- Track real-time impact\n- Save water and money\n\nEvery drop counts! 💧`
      });

      console.log(`✅ Welcome email sent to ${email}`);
    } catch (error) {
      console.error('❌ Welcome email failed:', error);
      // Don't throw - welcome email is not critical
    }
  }
}