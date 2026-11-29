const { SESv2Client, SendEmailCommand } = require("@aws-sdk/client-sesv2");

const sesClient = new SESv2Client({});
const MAX_REQUEST_BYTES = 10 * 1024;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

exports.handler = async (event = {}) => {
  const startedAt = Date.now();
  if (event.requestContext?.http?.method !== "POST") {
    logRequest(
      event,
      "contact_request_rejected",
      405,
      { reason: "method_not_allowed" },
      "warn"
    );
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const rawBody =
    typeof event.body === "string"
      ? event.isBase64Encoded
        ? Buffer.from(event.body, "base64").toString("utf8")
        : event.body
      : "";

  if (Buffer.byteLength(rawBody, "utf8") > MAX_REQUEST_BYTES) {
    logRequest(
      event,
      "contact_request_rejected",
      413,
      { reason: "request_too_large" },
      "warn"
    );
    return jsonResponse(413, { error: "Request is too large" });
  }

  let parsedBody;
  try {
    parsedBody = JSON.parse(rawBody || "{}");
  } catch {
    logRequest(
      event,
      "contact_request_rejected",
      400,
      { reason: "invalid_json" },
      "warn"
    );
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
    logRequest(
      event,
      "contact_request_rejected",
      400,
      { reason: "invalid_form_data" },
      "warn"
    );
    return jsonResponse(400, { error: "Invalid or incomplete form data" });
  }

  const senderEmail = process.env.SENDER_EMAIL;
  const contactEmail = process.env.CONTACT_EMAIL;
  if (!senderEmail || !contactEmail) {
    logRequest(
      event,
      "contact_email_configuration_missing",
      500,
      { reason: "missing_ses_configuration" },
      "error"
    );
    return jsonResponse(500, { error: "Email service is not configured" });
  }

  const emailBody = `Name: ${name}\nEmail: ${email}\n\n${message}`;

  try {
    const result = await sesClient.send(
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
                Data: emailBody,
                Charset: "UTF-8",
              },
            },
          },
        },
      })
    );

    logRequest(event, "contact_email_sent", 200, {
      sesMessageId: result.MessageId,
      messageLength: message.length,
      durationMs: Date.now() - startedAt,
      emailBody,
    });

    return jsonResponse(200, { message: "Message sent successfully" });
  } catch (error) {
    logRequest(
      event,
      "contact_email_failed",
      500,
      {
        errorName: error instanceof Error ? error.name : "UnknownError",
        durationMs: Date.now() - startedAt,
        emailBody,
      },
      "error"
    );
    return jsonResponse(500, { error: "Unable to send your message" });
  }
};

function logRequest(event, eventName, statusCode, details = {}, level = "info") {
  const http = event.requestContext?.http || {};
  const logEntry = {
    event: eventName,
    requestId: event.requestContext?.requestId,
    method: http.method,
    path: event.rawPath || http.path,
    routeKey: event.routeKey,
    statusCode,
    ...details,
  };

  console[level](JSON.stringify(logEntry));
}

function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  };
}
