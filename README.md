# mphanh.github.io

Mai Phuong Anh's Vue portfolio. The production site is intended to be served
from the root URL: <https://mphanh.github.io/>.

## Repository layout

- `portfolio/` — Vue 3 frontend and its build/deploy scripts.
- `portfolio-backend/` — AWS SAM template and Lambda API for SES contact
  notifications.
- `.github/workflows/main.yml` — builds the frontend once, then deploys it to
  S3 and GitHub Pages on pushes to `main`.

## Local development

Requirements: Node.js 20 and npm.

```powershell
cd portfolio
npm ci
npm run serve
```

Other useful frontend commands, run from `portfolio/`:

```powershell
npm run lint
npm run build
```

The production files are written to `portfolio/dist/`.

## Configure contact notifications with Amazon SES

The static frontend sends contact messages to an API Gateway HTTP API. A Lambda
function validates the submission and uses Amazon SES to email it to you; no
AWS credentials or email passwords are included in the browser.

1. In `us-east-1`, verify a domain you own as an SES identity and publish the
   DKIM DNS records SES provides. Use an address at that domain as the sender;
   avoid using a Gmail address as the SES sender because SES cannot authenticate
   on behalf of `gmail.com`.
2. If SES is still in its sandbox, also verify the notification recipient
   address (`mpa1998.ma@gmail.com`) in the same region.
3. From `portfolio-backend/`, install dependencies and deploy the SAM stack:

   ```powershell
   npm ci
   sam build
   sam deploy --guided --region us-east-1
   ```

   Set `SenderEmailAddress` to the verified-domain From address and
   `SenderIdentity` to the verified domain. Keep `ContactEmail` as the
   notification recipient.
   Set `AllowedOrigins` to the exact browser origins you use, comma-separated:
   `https://mphanh.github.io`, `http://localhost:8080`, and your S3 website
   origin if you use it. Do not include URL paths or trailing slashes.
4. Copy the `ContactApiUrl` output from the deployed stack. Add a repository
   **Actions variable** named `VUE_APP_CONTACT_API_URL` under **Settings →
   Secrets and variables → Actions → Variables**.
5. For local development, put the same API URL in
   `portfolio/.env.local`:

   ```text
   VUE_APP_CONTACT_API_URL=https://your-api-id.execute-api.us-east-1.amazonaws.com/prod/contact
   ```

The API URL is public configuration, not a secret. Vue embeds it during each
build, so changing the Actions variable takes effect on the next deployment.
The API has exact-origin CORS settings and API Gateway throttling. Without the
variable, the form asks visitors to email you directly. See
[`portfolio-backend/README.md`](portfolio-backend/README.md) for backend details.
That guide also covers AWS credential setup, subsequent SAM deployments,
CloudWatch log retention, and safely deleting the SAM stack.

## Deploy to S3 automatically

Pushing a commit to `main` triggers the GitHub Actions workflow. It installs
the frontend dependencies and builds the Vue app once, then deploys the same
`portfolio/dist/` build to both S3 and GitHub Pages.

Configure these repository **Actions secrets** under **Settings → Secrets and
variables → Actions**:

- `AWS_S3_BUCKET` — bucket name only, without `s3://`.
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`

The workflow currently uses `us-east-1`. The AWS credentials should be limited
to listing the target bucket and uploading objects to it. The bucket's static
website hosting, access policy, and any custom domain/CDN configuration are
separate from this upload workflow.

## Enable GitHub Pages deployment

One-time setup: in the repository, open **Settings → Pages**, then set
**Build and deployment → Source** to **GitHub Actions**. The workflow deploys
Pages automatically on each push to `main`; no separate Pages secret is
required.

The workflow requests the `pages: write` and `id-token: write` permissions for
the Pages deployment job. It publishes the build to the site root:
<https://mphanh.github.io/>.

`npm run deploy` in `portfolio/` is a separate, legacy manual method that pushes
`dist/` to a `gh-pages` branch. Do not use it alongside the workflow unless you
also switch the Pages source to that branch in repository settings.

## Troubleshooting

- If the Pages deployment fails, check **Settings → Pages** is set to **GitHub
  Actions**, then inspect the `deploy-pages` job in the Actions run.
- If an S3 upload fails, check the Actions run, the three required secrets, the
  AWS region, and the IAM permissions.
- Old S3 files are intentionally not deleted automatically. Remove obsolete
  files only after confirming the bucket contains no unrelated content.
