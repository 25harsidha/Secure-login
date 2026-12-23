# Secure Login System — Thiranex Internship Task

A beginner-friendly full-stack login application using HTML, CSS, JavaScript, Node.js, Express and SQLite.

## Features

- User registration and login
- Password hashing with bcrypt (12 salt rounds); plain-text passwords are never saved
- Username and password validation on both client and server
- Parameterized SQL statements to help prevent SQL injection
- Session-based authentication with an HTTP-only, SameSite=Lax cookie
- Session ID regeneration after login/registration to reduce session-fixation risk
- Logout and session destruction
- Login and registration rate limits
- Helmet security headers
- SQLite database for users and sessions

## Requirements

Install Node.js (LTS) on your computer. Check installation in Terminal:

```bash
node -v
npm -v
```

## Run in VS Code on macOS

1. Extract `Secure-Login-System.zip`.
2. Open the extracted `secure-login-system` folder in VS Code.
3. Open **Terminal → New Terminal**.
4. Install dependencies:

   ```bash
   npm install
   ```

5. Create your environment file:

   ```bash
   cp .env.example .env
   ```

6. Open `.env`. Replace `SESSION_SECRET` with a long random secret (at least 32 characters). Keep `.env` private; do not upload it to GitHub.
7. Start the app:

   ```bash
   npm start
   ```

8. Open **http://localhost:3000** in your browser.
9. Select Register, create an account, log out, and log in again to test the full flow.

## Project structure

```text
secure-login-system/
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── .env.example
├── .gitignore
├── package.json
├── server.js
└── README.md
```

## Database

On first run, the app automatically creates:
- `users.sqlite` — usernames and bcrypt password hashes
- `sessions.sqlite` — login sessions

Do not manually store or print users' passwords. The database files are generated locally and are excluded from Git by `.gitignore`.

## Important notes

- This is an educational internship project, not a production-ready identity platform.
- For a public HTTPS deployment, set `NODE_ENV=production` so cookies use the `Secure` flag. Configure Express proxy trust correctly if deploying behind a trusted reverse proxy.
- Use HTTPS, a persistent session store, CSRF protection appropriate to the deployment, account recovery, email verification, monitoring, and a security review before real-world use.
- Optional two-factor authentication (2FA) is listed as optional in the task screenshot and is not included in this starter version.
