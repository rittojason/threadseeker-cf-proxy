# Threads API Proxy Worker

A Cloudflare Worker that acts as a proxy for the Threads.net API, handling request forwarding and header modifications.

## Prerequisites

- Node.js (v16 or higher recommended)
- Cloudflare account
- Wrangler CLI

## Setup

1. Clone the repository:

```bash
git clone https://github.com/jschang19/threadseeker-cf-proxy-worker.git
```

2. Install dependencies:

```bash
pnpm install
```


3. Configure Wrangler:
Make sure you have authenticated with Cloudflare:

```bash
wrangler login
```

## Testing

Run the test suite using:

```bash
pnpm test
```

Tests are written using Vitest and the Cloudflare Workers test environment.

## Deployment

Deploy to Cloudflare Workers:

```bash
pnpm run cf-deploy
```

This will deploy the worker to your Cloudflare account.


## Project Structure

- `src/index.ts` - Main worker logic
- `test/` - Test files
- `wrangler.toml` - Cloudflare Workers configuration

## Configuration

The project uses several configuration files:

1. `wrangler.toml` - Cloudflare Workers configuration
2. `tsconfig.json` - TypeScript configuration
3. `.prettierrc` - Code formatting rules

## Features

- Proxies requests to Threads.net API
- Handles header modifications
- Manages CSRF tokens and authentication
- IP rotation functionality
- LSD token management

## Development Notes

- The worker uses TypeScript for type safety
- Tests are configured with Vitest
- Prettier is configured for code formatting
- Environment variables should be set in `.dev.vars` for local development