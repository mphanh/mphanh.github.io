# mphanh.github.io

Mai Phuong Anh's Vue portfolio. The production site is intended to be served
from the root URL: <https://mphanh.github.io/>.

## Repository layout

- `portfolio/` — Vue 3 frontend and its build/deploy scripts.
- `portfolio-backend/` — optional Express email API. The static contact form
  uses `mailto:` and does not require this backend.
- `.github/workflows/main.yml` — builds the frontend and syncs it to S3 on
  pushes to `main`.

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

## Deploy to S3 automatically

Pushing a commit to `main` triggers the GitHub Actions workflow. It installs
the frontend dependencies, builds the Vue app, then syncs `portfolio/dist/` to
the configured S3 bucket. The sync does not delete other objects in the bucket.

Configure these repository **Actions secrets** under **Settings → Secrets and
variables → Actions**:

- `AWS_S3_BUCKET` — bucket name only, without `s3://`.
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`

The workflow currently uses `us-east-1`. The AWS credentials should be limited
to listing the target bucket and uploading objects to it. The bucket's static
website hosting, access policy, and any custom domain/CDN configuration are
separate from this upload workflow.

## Deploy to GitHub Pages manually

From `portfolio/`, build and publish the `dist/` folder to the `gh-pages`
branch:

```powershell
npm ci
npm run build
npm run deploy
```

The first time, verify the repository's **Settings → Pages** deployment source
is set to the `gh-pages` branch and its root folder. The `homepage` value in
`portfolio/package.json` records the public site URL. The `publicPath` in
`portfolio/vue.config.js` keeps generated assets at the root, so avoid
publishing this build under `/portfolio/`.

## Troubleshooting

- If the page loads without styling or scripts, check that the Pages URL is the
  root URL and that its source is the `gh-pages` branch.
- If an S3 upload fails, check the Actions run, the three required secrets, the
  AWS region, and the IAM permissions.
- Old S3 files are intentionally not deleted automatically. Remove obsolete
  files only after confirming the bucket contains no unrelated content.
