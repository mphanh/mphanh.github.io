const { SESv2Client, SendEmailCommand } = require("@aws-sdk/client-sesv2");

const sesClient = new SESv2Client({});
const MAX_REQUEST_BYTES = 10 * 1024;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.handler = async (event = {}) => {
  if (event.requestContext?.http?.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const rawBody =
    typeof event.body === "string"
      ? event.isBase64Encoded
        ? Buffer.from(event.body, "base64").toString("utf8")
        : event.body
      : "";

  if (Buffer.byteLength(rawBody, "utf8") > MAX_REQUEST_BYTES) {
    return jsonResponse(413, { error: "Request is too large" });
  }

  let parsedBody;
  try {
    parsedBody = JSON.parse(rawBody || "{}");
  } catch {
    return jsonResponse(400, { error: "Invalid JSON request body" });
  }

  const formData =
    parsedBody && typeof parsedBody === "object" && !Array.isArray(parsedBody)
      ? parsedBody
      : {};
  const name = typeof formData.name === "string" ? formData.name.trim() : "";
  const email = typeof formData.email === "string" ? formData.email.trim() : "";
  const message =
    typeof formData.message === "string" ? formData.message.trim() : "";

  if (
    !name ||
    !email ||
    !message ||
    name.length > 100 ||
    email.length > 254 ||
    message.length > 1500 ||
    !emailPattern.test(email)
  ) {
    return jsonResponse(400, { error: "Invalid or incomplete form data" });
  }

  const senderEmail = process.env.SENDER_EMAIL;
  const contactEmail = process.env.CONTACT_EMAIL;
  if (!senderEmail || !contactEmail) {
    console.error("SES sender or recipient configuration is missing");
    return jsonResponse(500, { error: "Email service is not configured" });
  }

  try {
    await sesClient.send(
      new SendEmailCommand({
        FromEmailAddress: senderEmail,
        Destination: {
          ToAddresses: [contactEmail],
        },
        ReplyToAddresses: [email],
        Content: {
          Simple: {
            Subject: {
              Data: "New portfolio contact message",
              Charset: "UTF-8",
            },
            Body: {
              Text: {
                Data: `Name: ${name}\nEmail: ${email}\n\n${message}`,
                Charset: "UTF-8",
              },
            },
          },
        },
      })
    );

    return jsonResponse(200, { message: "Message sent successfully" });
  } catch (error) {
    console.error(
      "SES email delivery failed:",
      error instanceof Error ? error.name : "Unknown error"
    );
    return jsonResponse(500, { error: "Unable to send your message" });
  }
};

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  };
}
