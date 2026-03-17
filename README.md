# SvelteKit + better-auth + SQLite Todo App

A full-stack Todo application built with [SvelteKit](https://kit.svelte.dev/), [better-auth](https://better-auth.com/) for authentication, and [SQLite](https://www.sqlite.org/) for data storage.

## Features

- Email/password user registration and login
- Per-user Todo CRUD (create, list, toggle completion, delete)
- SvelteKit Form Actions with progressive enhancement
- Server-side session management via better-auth
- Automated CI/CD with GitHub Actions
- AI-powered code review and CI fix automation via [Oz Agent](https://www.warp.dev/oz)

## Tech Stack

- **SvelteKit** — Full-stack web framework (Svelte 5 / runes mode)
- **better-auth** — TypeScript-first authentication library
- **better-sqlite3** — Fast SQLite bindings for Node.js
- **Vitest** — Unit and integration testing
- **Vite** — Build tool

## Prerequisites

- Node.js 20+
- npm

## Getting Started

Install dependencies:

```sh
npm install
```

Create a `.env` file in the project root:

```sh
BETTER_AUTH_SECRET=<random-secret-string>
BETTER_AUTH_URL=http://localhost:5173
```

You can generate a secret with:

```sh
openssl rand -base64 32
```

Run the better-auth migration to create authentication tables:

```sh
npx @better-auth/cli migrate
```

Start the development server:

```sh
npm run dev
```

## Testing

Run the test suite with:

```sh
npm test
```

This runs [Vitest](https://vitest.dev/) in single-run mode. Tests are located in `tests/`.

## Type Checking

```sh
npm run check
```

## Building

To create a production build:

```sh
npm run build
```

Preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.

## CI/CD

This project uses GitHub Actions for continuous integration and AI-powered automation.

### CI Pipeline (`.github/workflows/ci.yml`)

Runs on every push and pull request to `master`:

- Installs dependencies
- Runs the test suite (`npm test`)
- Runs type checking (`npm run check`)

### Oz Agent Workflows

The following workflows use [Warp's Oz Agent](https://www.warp.dev/oz) to automate common development tasks. They require a `WARP_API_KEY` repository secret.

#### Auto-fix Failing CI (`.github/workflows/oz-fix-failing-checks.yml`)

When the CI pipeline fails, Oz Agent automatically:
1. Reads the failure logs
2. Identifies and fixes the root cause
3. Creates a fix PR targeting the failing branch

#### Automated PR Review (`.github/workflows/oz-review-pr.yml`)

When a PR is opened or marked ready for review, Oz Agent reviews the diff for bugs, security issues, error handling gaps, and style problems, then posts a summary comment.

#### Respond to Comments (`.github/workflows/oz-respond-to-comment.yml`)

Mention `@oz-agent` in a PR comment to get AI-assisted responses. Oz Agent can answer questions about the code or implement requested changes directly.

### Setup

To enable the Oz Agent workflows, add your Warp API key as a repository secret:

1. Go to **Settings > Secrets and variables > Actions** in your GitHub repository
2. Add a new secret named `WARP_API_KEY` with your [Warp API key](https://www.warp.dev/)

## Project Structure

```
src/
├── app.d.ts                          # Type definitions (App.Locals, Todo)
├── hooks.server.ts                   # Auth hooks
├── lib/
│   ├── auth-client.ts                # Client-side auth helper
│   └── server/
│       ├── auth.ts                   # better-auth configuration
│       ├── database.ts               # SQLite connection + Todo table init
│       └── todo-repository.ts        # Todo CRUD repository
└── routes/
    ├── +layout.server.ts             # Pass auth info to client
    ├── +layout.svelte                # Navigation + layout
    ├── +page.svelte                  # Landing page
    ├── login/
    │   └── +page.svelte              # Login page
    ├── signup/
    │   └── +page.svelte              # Sign-up page
    └── todos/
        ├── +page.server.ts           # Entry point (DB injection)
        ├── page-server.ts            # load + Form Actions
        └── +page.svelte              # Todo list UI
```
