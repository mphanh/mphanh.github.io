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
    },
    body: JSON.stringify(body),
  };
}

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
  let command;

  process.env.SENDER_EMAIL = "notifications@example.com";
  process.env.CONTACT_EMAIL = "owner@example.com";
  SESv2Client.prototype.send = async (sentCommand) => {
    command = sentCommand;
    return {};
  };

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
  } finally {
    SESv2Client.prototype.send = originalSend;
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
