# Google and GitHub sign-in

Serve the frontend directory at https://specpilot.com/ and deploy the updated FastAPI app to the API host used in frontend/js/login.js. The static host must serve /social-callback.html directly, including when a query string is present. The repository's root vercel.json routes requests to FastAPI, so use the frontend directory as the static site root.

1. Create a [Google web application OAuth client](https://console.cloud.google.com/apis/credentials). Configure the consent screen and add test users if the app is in testing.
2. Register a [GitHub OAuth App](https://github.com/settings/applications/new).
3. Set the Google authorized redirect URI and GitHub authorization callback URL to the same exact address.

    https://specpilot.com/social-callback.html

4. Set these environment variables on the backend. Keep secrets out of the static frontend, Git, and chat.

| Variable | Value |
| --- | --- |
| GOOGLE_CLIENT_ID | Google web client ID |
| GOOGLE_CLIENT_SECRET | Google web client secret |
| GITHUB_CLIENT_ID | GitHub OAuth App client ID |
| GITHUB_CLIENT_SECRET | GitHub OAuth App client secret |
| SOCIAL_REDIRECT_URI | Optional override for the callback address above |

5. Restart the backend with its existing JWT_SECRET_KEY and database settings. The existing create_all call creates social_identities on startup. Ensure the database role can create the table or provision it from the SQLAlchemy model before deployment.
6. Try each provider with a test account. Verify cancellation returns to sign-in, new users reach the dashboard, and returning users see the same workspace. Verified Gmail and Google Workspace users can sign in directly to a matching account if no other Google identity is linked. Existing accounts with third-party email addresses, a different Google identity, or a GitHub linking request require authentication with the original method once. The linking request expires after ten minutes.

## Local development

With the repository served on port 5500, open http://localhost:5500/frontend/ and register http://localhost:5500/frontend/social-callback.html as the Google authorized redirect URI. When serving frontend/ directly, open http://localhost:5500/ and keep the same registered Google callback. The nested callback page supports this layout. Local Google sign-in reads the registered redirect from the downloaded Web client file and uses its hostname before starting the sign-in flow. The frontend uses http://127.0.0.1:8000 automatically on localhost and 127.0.0.1. Local and deployed accounts can be in different databases.

Use a development Google OAuth Web application. Supply GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to the backend process, or store the downloaded Web client JSON at ~/.config/specpilot/google-client.json with owner-only permissions. The loopback server reads the file on demand when the environment variables are absent. Keep credentials outside the served directory. For GitHub use development credentials in the backend environment.

Run the isolated backend tests from the repository root with `PYTHONPATH=backend .venv/bin/python -m unittest discover -s backend/tests`. They use an in-memory database and simulated provider responses.
