require("dotenv").config();

const express = require("express");
const bodyParser = require("body-parser");
const nodemailer = require("nodemailer");
const cors = require("cors");

const app = express();
const port = process.env.PORT || 3000;
const { GMAIL_USER, GMAIL_APP_PASSWORD, ALLOWED_ORIGIN } = process.env;

const missingEnvironment = [
  ["GMAIL_USER", GMAIL_USER],
  ["GMAIL_APP_PASSWORD", GMAIL_APP_PASSWORD],
  ["ALLOWED_ORIGIN", ALLOWED_ORIGIN],
]
  .filter(([, value]) => !value)
  .map(([name]) => name);

if (missingEnvironment.length) {
  throw new Error(
    `Missing required environment variables: ${missingEnvironment.join(", ")}`
  );
}

const transporter = nodemailer.createTransport({
  service: "Gmail",
  auth: {
    user: GMAIL_USER,
    pass: GMAIL_APP_PASSWORD,
  },
});

app.use(bodyParser.json({ limit: "10kb" }));
app.use(cors({ origin: ALLOWED_ORIGIN }));

app.post("/send-email", async (req, res) => {
  const { name, email, text } = req.body || {};
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim() : "";
  const cleanText = typeof text === "string" ? text.trim() : "";

  if (
    !cleanName ||
    !cleanEmail ||
    !cleanText ||
    cleanName.length > 100 ||
    cleanEmail.length > 254 ||
    cleanText.length > 5000
  ) {
    return res.status(400).json({ error: "Invalid or incomplete form data" });
  }

  if (!isValidEmail(cleanEmail)) {
    return res.status(400).json({ error: "Invalid email address" });
  }

  try {
    await transporter.sendMail({
      from: GMAIL_USER,
      to: GMAIL_USER,
      replyTo: cleanEmail,
      subject: "New portfolio contact message",
      text: `Name: ${cleanName}\nEmail: ${cleanEmail}\n\n${cleanText}`,
    });
    return res.status(200).json({ message: "Email sent successfully" });
  } catch (error) {
    console.error(
      "Email delivery failed:",
      error instanceof Error ? error.message : "Unknown email delivery error"
    );
    return res.status(500).json({ error: "Unable to send email" });
  }
});

function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
