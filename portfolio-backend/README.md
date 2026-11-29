# Contact form API

The static portfolio sends contact submissions to an API Gateway HTTP API. The
API invokes Lambda, validates the request, and sends a notification with Amazon
SES. The notification is addressed to `ContactEmail`; the visitor's address is
included in the message and used as Reply-To.

## Prerequisites

- Node.js 20 or later and npm (Lambda runs Node.js 22).
- AWS CLI and AWS SAM CLI.
- AWS credentials authorized to deploy CloudFormation, Lambda, API Gateway,
  IAM roles, CloudWatch Logs, and SAM deployment artifacts.
- A sending domain you control, with access to edit its DNS records.

Use an AWS IAM Identity Center/SSO profile or another approved IAM identity;
do not use root access keys or commit credentials. Configure SSO if needed:

```powershell
aws configure sso
aws sso login
aws sts get-caller-identity
sam --version
```

The final two commands should succeed before deployment.

## Prepare Amazon SES

SES identities are regional, so do these steps in `us-east-1`:

1. In the SES console, create and verify a **domain identity** for a domain you
   own. Enable Easy DKIM and publish the CNAME records SES provides in your
   domain's DNS. Wait until SES reports the identity and DKIM as verified.
2. Set `SenderEmailAddress` to an address at that domain, such as
   `contact@example.com`, and `SenderIdentity` to the verified domain,
   `example.com`. The sender address does not need to be a working inbox.
3. Keep `ContactEmail` set to the inbox that should receive notifications. If
   SES is still in the sandbox, verify that recipient address in SES too.

Do not use a Gmail address as the sender. Verifying a Gmail address in SES
doesn't authorize SES to send on behalf of `gmail.com`, which can cause
authentication and inbox-placement problems. A Gmail address is fine as the
notification recipient.

## Deploy the backend

From this directory, build and deploy the SAM application:

```powershell
npm ci
sam build
sam deploy --guided --region us-east-1
```

On the first deployment, answer the guided prompts:

- **Stack name**: `sam-app` (or choose another name and use it in later commands).
- **Region**: `us-east-1`.
- **ContactEmail**: the notification inbox (defaults to
  `mpa1998.ma@gmail.com`).
- **SenderEmailAddress**: verified sender address at your domain.
- **SenderIdentity**: the verified SES domain.
- **AllowedOrigins**: comma-separated exact browser origins, with no paths or
  trailing slashes. Include `https://mphanh.github.io` and
  `http://localhost:8080` for local development. Include the S3 website origin
  only if visitors use that URL too.
- **Confirm changes before deploy**: `Y`.
- **Allow SAM CLI IAM role creation**: `Y`.
- **Save arguments to configuration file**: `Y`.

The saved `samconfig.toml` lets subsequent deployments use the same stack and
parameters. Review it before committing; keep credentials and other sensitive
local configuration out of Git.

After the initial deployment, deploy backend code or template changes with:

```powershell
sam build
sam deploy --region us-east-1
```

The CloudFormation output named `ContactApiUrl` is the endpoint the frontend
must call. The Lambda role is restricted to `ses:SendEmail` on the configured
sender identity. The HTTP API allows POST from the configured origins and
applies request throttling.

## Connect and deploy the frontend

In the GitHub repository, open **Settings → Secrets and variables → Actions →
Variables** and add a repository variable:

- Name: `VUE_APP_CONTACT_API_URL`
- Value: the deployed `ContactApiUrl` output, including `/prod/contact`.

This is a public API endpoint, not a secret. The GitHub Actions workflow reads
it while building the frontend; push to `main` or rerun the deployment workflow
to publish the updated site. For local development, create
`portfolio/.env.local` with:

```text
VUE_APP_CONTACT_API_URL=https://your-api-id.execute-api.us-east-1.amazonaws.com/prod/contact
```

Restart the local development server after editing the file.

## Verify the deployment

Submit a valid test through the deployed website. A successful response means
the API accepted the request; check the Lambda's CloudWatch log group for
`contact_email_sent` and its SES message ID. SES acceptance alone does not
guarantee inbox placement. Check the recipient's Spam/All Mail folders or use
SES deliverability events to investigate delivery.

The Lambda logs include the full email body (visitor name, reply address, and
message) for troubleshooting. Treat these logs as personal data: restrict
CloudWatch access and set a short retention period, such as 14 days. In
CloudWatch, open **Logs → Log groups**, select the Lambda log group, then use
**Actions → Edit retention setting**.

## Remove the deployed backend

To delete the API, Lambda, IAM role, and other resources managed by the SAM
stack, run:

```powershell
sam delete --stack-name sam-app --region us-east-1
```

Replace `sam-app` if you chose a different stack name. Review the prompts and
confirm the deletion; do not use `--no-prompts` unless you are certain of the
target stack. This does not delete the S3 website or GitHub Pages site.

Stack deletion does not remove SES identities or the account-level Virtual
Deliverability Manager setting. Lambda's CloudWatch log group may also remain;
delete it separately in CloudWatch if you want to erase the stored log content.
To disable the contact API on the website, remove the
`VUE_APP_CONTACT_API_URL` Actions variable and redeploy the frontend.

## Local checks

```powershell
npm ci
npm test
sam validate --lint --template-file template.yaml
```

Backend tests mock SES and do not send real email.
