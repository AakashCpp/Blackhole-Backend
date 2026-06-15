import nodemailer from "nodemailer";

/**
 * Utility function to send emails
 * @param {Object} options - Contains 'to', 'subject', and 'html'
 */
export const sendEmail = async (options) => {
  try {
    // 1. Create a Transporter (Ye hamara digital postman hai)
    // Humne iski details .env file mein set ki thi
    const transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // 2. Define the email options (Kisko bhejna hai, kya bhejna hai)
    const mailOptions = {
      from: `"CyberSentinel X" <${process.env.EMAIL_USER}>`, // Sender details
      to: options.to, // Receiver email
      subject: options.subject, // Email Subject
      html: options.html, // Email Body (HTML format)
    };

    // 3. Send the email
    const info = await transporter.sendMail(mailOptions);

    // Development mein console log karke dekhne ke liye ki mail gaya ya nahi
    if (process.env.NODE_ENV === "development") {
      console.log(`✅ Email sent successfully to: ${options.to}`);
    }

    return info;
  } catch (error) {
    console.error("❌ Error sending email: ", error.message);
    // Error ko throw karenge taaki Auth Service isko catch karke user ko bata sake
    throw new Error(
      "Email could not be sent. Please check server configuration.",
    );
  }
};
