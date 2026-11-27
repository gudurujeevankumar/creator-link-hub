# JEEVAN — Creator Link Hub

**Telugu-first AI & Coding** · *Learn with Joy. Build with Curiosity.*

A mobile-first creator link hub and resource platform for YouTube, Instagram, and social audiences, featuring a static JSON-driven public website and a private GitHub-backed admin dashboard.

- **Canonical Repository:** `https://github.com/gudurujeevankumar/creator-link-hub`
- **Default Branch:** `main`

---

## Technology Stack

- **Frontend:** React 18, Vite 6, React Router v6, Vanilla CSS (design tokens), Lucide React
- **Content Storage:** Static JSON files in `public/data/` (`education.json`, `shopping.json`, `settings.json`) and images in `public/images/`
- **Backend / Auth:** Netlify Functions (Node.js built-ins: `crypto`, `Buffer`, global `fetch`)
- **Authentication:** GitHub App OAuth with PKCE (`S256`), HMAC-SHA256 OAuth state, and AES-256-GCM encrypted `__Host-session` cookie
- **Publishing:** Single atomic commit via GitHub Git Database (Trees) API

---

## Project Structure

```text
creator-link-hub/
├── public/
│   ├── data/
│   │   ├── education.json
│   │   ├── shopping.json
│   │   └── settings.json
│   ├── images/
│   │   ├── profile/placeholder.svg
│   │   ├── placeholder.svg
│   │   ├── education/
│   │   └── shopping/
│   └── favicon.svg
├── netlify/
│   └── functions/
│       ├── _lib/
│       │   ├── config.js
│       │   ├── github.js
│       │   ├── session.js
│       │   └── validation.js
│       ├── auth-start.js
│       ├── auth-callback.js
│       ├── auth-logout.js
│       └── github-api.js
├── src/
│   ├── admin/
│   │   ├── components/ (AdminLayout, DraftPreviewModal, ImageUploader)
│   │   ├── forms/ (ResourceForm)
│   │   └── managers/ (ResourceManager, CategoriesManager, SettingsManager)
│   ├── components/ (Header, Footer, SocialLinks, SearchBar, CategoryFilter, ResourceCard, ProductCard, PublishingStatus)
│   ├── config/socialLinks.js
│   ├── context/ (AuthContext, AdminDraftContext)
│   ├── hooks/usePageMeta.js
│   ├── pages/ (Home, Education, Shop, AdminLogin, AdminCallback, AdminDashboard)
│   ├── services/ (contentService, adminService)
│   ├── styles/ (variables.css, global.css, public.css, admin.css)
│   └── utils/ (constants, dateUtils, slugify, validation)
├── tests/
├── netlify.toml
├── .env.example
└── package.json
```

---

## Local Development

### Prerequisites
- Node.js 20+ (tested on Node v24.21.0)
- npm 10+

### Setup & Run
```bash
npm install
npm run dev
```

### Local Testing & Production Build
```bash
# Run automated unit, security, and mocked function integration tests
npm test

# Build production bundle into dist/
npm run build

# Preview production bundle locally
npm run preview
```

> **Note:** Local `npm run dev` serves the frontend SPA. Full OAuth and Netlify Functions execution requires Netlify CLI (`netlify dev`) or deployment to Netlify with the environment variables configured below.

---

## Environment Variables

Copy `.env.example` for reference, but **never commit `.env` files or secrets to Git**. Set all server-side variables in **Netlify Dashboard → Site configuration → Environment variables**.

| Variable | Secret? | Purpose |
|---|---|---|
| `GITHUB_APP_CLIENT_ID` | No | GitHub App OAuth Client ID |
| `GITHUB_APP_CLIENT_SECRET` | **YES** | GitHub App OAuth Client Secret |
| `SESSION_SECRET` | **YES** | 64-char hex string (32 bytes) for AES-256-GCM & HMAC-SHA256 |
| `GITHUB_CALLBACK_URL` | No | Fixed callback URL: `https://<your-site>.netlify.app/admin/callback` |
| `ALLOWED_ORIGIN` | No | Exact site origin: `https://<your-site>.netlify.app` |
| `GITHUB_REPO_OWNER` | No | `gudurujeevankumar` |
| `GITHUB_REPO_NAME` | No | `creator-link-hub` |
| `GITHUB_BRANCH` | No | `main` |
| `ALLOWED_GITHUB_LOGIN` | No | `gudurujeevankumar` |

Generate a 32-byte `SESSION_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Status of Setup Steps

### Already Completed (in this workspace)
- Complete React + Vite frontend (`/`, `/education`, `/shop`, `/admin/*`)
- Centralized `src/config/socialLinks.js` and initial empty `public/data/*.json` schemas
- Four Netlify Functions (`auth-start`, `auth-callback`, `auth-logout`, `github-api`) with PKCE S256, AES-256-GCM `__Host-session` cookies, server-side schema & image signature validation, and atomic Git Trees publishing
- `netlify.toml` SPA routing and security headers
- Automated test suite (`npm test`) and production build (`npm run build`)

### Requires Manual Owner Action (External Accounts)
1. **Push code to GitHub:** Initialize Git locally and push to `https://github.com/gudurujeevankumar/creator-link-hub.git` (`main` branch).
2. **Create & Install GitHub App:**
   - Go to **GitHub Settings → Developer settings → GitHub Apps → New GitHub App**.
   - Set **Homepage URL** to `https://<your-site>.netlify.app`.
   - Set **Callback URL** to `https://<your-site>.netlify.app/admin/callback`.
   - Disable Webhooks.
   - Set **Repository permissions**:
     - `Contents`: **Read and write**
     - `Metadata`: **Read-only** (mandatory)
   - Under **Optional Features**, opt in to **User-to-token expiration** (tokens expire after ~8 hours).
   - Generate a **Client Secret** and note the **Client ID**.
   - Install the App **only on `gudurujeevankumar/creator-link-hub`**.
3. **Connect & Configure Netlify:**
   - Connect `gudurujeevankumar/creator-link-hub` in Netlify (build command: `npm run build`, publish directory: `dist`).
   - Add all environment variables listed above in Netlify Dashboard.
   - Deploy `main`.

---

## Admin Login & Publishing Workflow

1. Navigate to `/admin/login` and click **Sign in with GitHub**.
2. Authorize the GitHub App. `auth-callback` verifies PKCE, HMAC state, your `gudurujeevankumar` login, and push access to `creator-link-hub`.
3. Add, edit, reorder, or delete Education resources, Shopping products, Categories, or Settings. All changes stay in local **DRAFT** state.
4. Click **Preview Drafts** to inspect how Home, Education, and Shopping will look before publishing.
5. Click **Publish Batch** to create **one atomic Git commit** containing all modified JSON files and validated images.
6. Netlify detects the push to `main` and automatically deploys the updated static site.

---

## Security Considerations

- **No browser tokens:** GitHub access tokens are encrypted inside an `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/` `__Host-session` cookie and never sent to browser JavaScript.
- **Stateless cookie trade-off:** Logout clears the cookie in the current browser; there is no server-side session store. Sessions expire automatically when the GitHub token expires (~8 hours), requiring re-login.
- **Server-side validation:** `github-api` independently validates strict Base64, ≤ 2 MB decoded size, MIME types, magic-byte file signatures, safe filenames, and resource JSON schemas before creating any Git blob.
- **Conflict safety:** Branch updates use `force: false`. HTTP `409` retries safely (up to 2×); HTTP `422` surfaces validation errors without blind retries. Drafts are preserved on all failures.

---

## Netlify Free-Tier Usage Considerations

- The Netlify Starter (Free) plan provides **300 monthly credits** (no automatic paid upgrades; sites pause if exhausted).
- Each successful production deploy costs **15 credits**; bandwidth (**20 credits/GB**), web requests (**2 credits/10,000 requests**), and function compute (**10 credits/GB-hour**) share the same 300-credit pool.
- **Best practice:** Batch multiple resource additions/edits into a single **Publish Batch** click (e.g., 1–2 publishes per week) rather than deploying after every individual link.

---

## Troubleshooting

- **401 Session Expired in Admin:** Your ~8-hour GitHub user token expired. Sign in again at `/admin/login`.
- **403 Repository Access Error:** Verify the GitHub App is installed on `gudurujeevankumar/creator-link-hub` with `Contents: Read and write`.
- **409 Conflict during Publish:** Another commit updated `main` concurrently. The backend retries up to 2× automatically; if it persists, click **Publish Batch** again (your draft is preserved).
- **422 Validation Error:** Check the error banner; your draft is preserved so you can fix the invalid field and retry.
