const assert = require("node:assert/strict");
const { test } = require("node:test");
const { SESv2Client, SendEmailCommand } = require("@aws-sdk/client-sesv2");
const { handler } = require("./server");

function postRequest(body) {
  return {
    requestContext: {
      http: {
        method: "POST",
      },
      requestId: "test-request-id",
    },
    rawPath: "/prod/contact",
    routeKey: "POST /contact",
    body: JSON.stringify(body),
  };
}

test("logs API metadata for rejected methods", async () => {
  const originalWarn = console.warn;
  const logs = [];
  console.warn = (entry) => logs.push(JSON.parse(entry));

  try {
    const response = await handler({
      ...postRequest({}),
      requestContext: {
        http: {
          method: "GET",
          path: "/prod/contact",
        },
        requestId: "test-request-id",
      },
      routeKey: "GET /contact",
    });

    assert.equal(response.statusCode, 405);
    assert.deepEqual(logs, [
      {
        event: "contact_request_rejected",
        requestId: "test-request-id",
        method: "GET",
        path: "/prod/contact",
        routeKey: "GET /contact",
        statusCode: 405,
        reason: "method_not_allowed",
      },
    ]);
  } finally {
    console.warn = originalWarn;
  }
});

test("rejects invalid contact data without sending email", async () => {
  const response = await handler(
    postRequest({ name: "Visitor", email: "not-an-email", message: "Hello" })
  );

  assert.equal(response.statusCode, 400);
  assert.deepEqual(JSON.parse(response.body), {
    error: "Invalid or incomplete form data",
  });
});

test("returns 413 for an oversized request body", async () => {
  const response = await handler({
    ...postRequest({}),
    body: "x".repeat(10 * 1024 + 1),
  });

  assert.equal(response.statusCode, 413);
});

test("rejects a JSON null body", async () => {
  const response = await handler({
    ...postRequest(null),
    body: "null",
  });

  assert.equal(response.statusCode, 400);
});

test("sends a validated notification through SES", async () => {
  const originalSend = SESv2Client.prototype.send;
  const previousSender = process.env.SENDER_EMAIL;
  const previousRecipient = process.env.CONTACT_EMAIL;
  const originalInfo = console.info;
  let command;
  const logs = [];

  process.env.SENDER_EMAIL = "notifications@example.com";
  process.env.CONTACT_EMAIL = "owner@example.com";
  SESv2Client.prototype.send = async (sentCommand) => {
    command = sentCommand;
    return { MessageId: "ses-message-id" };
  };
  console.info = (entry) => logs.push(JSON.parse(entry));

  try {
    const response = await handler(
      postRequest({
        name: "Visitor",
        email: "visitor@example.com",
        message: "I would like to get in touch.",
      })
    );

    assert.equal(response.statusCode, 200);
    assert.ok(command instanceof SendEmailCommand);
    assert.deepEqual(command.input.Destination.ToAddresses, [
      "owner@example.com",
    ]);
    assert.deepEqual(command.input.ReplyToAddresses, ["visitor@example.com"]);
    assert.match(command.input.Content.Simple.Body.Text.Data, /get in touch/);
    assert.equal(logs.length, 1);
    assert.equal(logs[0].event, "contact_email_sent");
    assert.equal(logs[0].requestId, "test-request-id");
    assert.equal(logs[0].method, "POST");
    assert.equal(logs[0].path, "/prod/contact");
    assert.equal(logs[0].routeKey, "POST /contact");
    assert.equal(logs[0].statusCode, 200);
    assert.equal(logs[0].sesMessageId, "ses-message-id");
    assert.equal(logs[0].messageLength, "I would like to get in touch.".length);
    assert.equal(Number.isInteger(logs[0].durationMs), true);
    assert.equal(JSON.stringify(logs).includes("visitor@example.com"), false);
    assert.equal(
      JSON.stringify(logs).includes("I would like to get in touch."),
      false
    );
  } finally {
    SESv2Client.prototype.send = originalSend;
    console.info = originalInfo;
    if (previousSender === undefined) {
      delete process.env.SENDER_EMAIL;
    } else {
      process.env.SENDER_EMAIL = previousSender;
    }
    if (previousRecipient === undefined) {
      delete process.env.CONTACT_EMAIL;
    } else {
      process.env.CONTACT_EMAIL = previousRecipient;
    }
  }
});

test("logs SES failures without logging contact details", async () => {
  const originalSend = SESv2Client.prototype.send;
  const originalError = console.error;
  const previousSender = process.env.SENDER_EMAIL;
  const previousRecipient = process.env.CONTACT_EMAIL;
  const logs = [];

  process.env.SENDER_EMAIL = "notifications@example.com";
  process.env.CONTACT_EMAIL = "owner@example.com";
  SESv2Client.prototype.send = async () => {
    throw new Error("SES rejected visitor@example.com");
  };
  console.error = (entry) => logs.push(JSON.parse(entry));

  try {
    const response = await handler(
      postRequest({
        name: "Private Visitor Name",
        email: "visitor@example.com",
        message: "Private contact message.",
      })
    );

    assert.equal(response.statusCode, 500);
    assert.equal(logs.length, 1);
    assert.equal(logs[0].event, "contact_email_failed");
    assert.equal(logs[0].requestId, "test-request-id");
    assert.equal(logs[0].method, "POST");
    assert.equal(logs[0].path, "/prod/contact");
    assert.equal(logs[0].routeKey, "POST /contact");
    assert.equal(logs[0].statusCode, 500);
    assert.equal(logs[0].errorName, "Error");
    assert.equal(Number.isInteger(logs[0].durationMs), true);
    assert.equal(JSON.stringify(logs).includes("visitor@example.com"), false);
    assert.equal(JSON.stringify(logs).includes("Private"), false);
  } finally {
    SESv2Client.prototype.send = originalSend;
    console.error = originalError;
    if (previousSender === undefined) {
      delete process.env.SENDER_EMAIL;
    } else {
      process.env.SENDER_EMAIL = previousSender;
    }
    if (previousRecipient === undefined) {
      delete process.env.CONTACT_EMAIL;
    } else {
      process.env.CONTACT_EMAIL = previousRecipient;
    }
  }
});
