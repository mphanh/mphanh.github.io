# Contact form API

This backend is an AWS Lambda function exposed by an API Gateway HTTP API. It
validates contact submissions and sends notification email through Amazon SES.
The browser never receives AWS credentials or SES permissions.

## Prerequisites

- Node.js 20 or later and npm
- AWS CLI and AWS SAM CLI
- AWS credentials authorized to create/update the SAM stack resources
- A verified SES sender identity in the deployment region

SES identities are region-specific. The default deployment region is
`us-east-1`. In the SES sandbox, the notification recipient must also be
verified.

## Deploy

From this directory:

```powershell
npm ci
sam build
sam deploy --guided
```

Use `us-east-1` and provide these SAM parameters:

- `ContactEmail`: address that receives notifications.
- `SenderEmailAddress`: verified address used in the email's From field.
- `SenderIdentity`: the exact SES identity name used for IAM permission. Use
  the verified sender address when verifying an email address, or the verified
  domain when sending from an address at that domain.
- `AllowedOrigins`: comma-separated origins that may call the API. Include
  `https://mphanh.github.io`, `http://localhost:8080` for local development,
  and the exact S3 website origin if the site is served there. Origins must not
  contain paths or trailing slashes.

The function is granted only `ses:SendEmail` on the configured identity. The
HTTP API allows POST from the configured origins and applies a low request-rate
throttle. `sam deploy --guided` records deployment settings in `samconfig.toml`;
review that file before committing it if it contains account-specific values.

After deployment, copy the `ContactApiUrl` CloudFormation output. Set it as the
`VUE_APP_CONTACT_API_URL` Actions variable in the GitHub repository and as
`VUE_APP_CONTACT_API_URL` in `portfolio/.env.local` for local builds. The root
[README](../README.md#configure-contact-notifications-with-amazon-ses) describes
frontend configuration and automatic deployment.

## Local checks

```powershell
npm ci
npm test
```

Tests validate request handling and mock the SES client; they do not send real
email. A live notification requires a deployed stack and correctly verified SES
identities. The Lambda writes structured delivery status, request IDs, SES
message IDs, API method/path/route, status, duration, message length, and the
complete email body to CloudWatch Logs. The body includes the visitor's name,
reply email, and message. Limit CloudWatch Logs access to trusted operators and
configure a retention period appropriate for this personal data.
