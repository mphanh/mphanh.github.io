# Portfolio backend

The contact API is optional; the static portfolio form uses the visitor's email
app and does not call this server.

To run this API locally, copy `.env.example` to `.env` and set:

- `GMAIL_USER`: Gmail account used to send and receive contact messages.
- `GMAIL_APP_PASSWORD`: app password for that account. Remove spaces and do not
  commit it.
- `ALLOWED_ORIGIN`: exact browser origin permitted to call the API.
- `PORT` (optional): listening port; defaults to `3000`.

Install dependencies with `npm install`, then start the server with `npm start`.
The server loads `.env` when present and refuses to start when a required
variable is missing. Variables configured by the hosting provider take
precedence, so deployments do not need a `.env` file.
