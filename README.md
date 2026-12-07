# REVENOR — Королі та Лорди

Telegram Mini App: medieval online strategy.

## Run locally
Requires Node.js 20+.

```bash
npm install
npm start
```

Open http://localhost:3000.

## Deploy on Render
- Set the `TELEGRAM_BOT_TOKEN` environment variable to the token from BotFather. Production API mutations are rejected until Telegram `initData` is verified.
- Repository: pokort12t/-999
- Branch: main
- Root Directory: leave blank
- Build Command: npm install
- Start Command: npm start
- Environment: Node

## Development and tests
- Run `npm test` to check the server and embedded browser script syntax.
- In local development without `TELEGRAM_BOT_TOKEN`, the browser uses a local development player ID. Do not use this fallback in production.

## Prototype features
- Responsive phone interface and Telegram Web Apps SDK
- Shared world map with 12 regions
- Server-side kingdom founding and region ownership
- Starting resources
- Four buildable structures with resource costs
- Shared event chronicle

## Important limitations
This is an early prototype, not the complete game. World data currently lives in server memory and resets when the server restarts or redeploys. Player identity currently uses a browser-local ID, not verified Telegram identity. PostgreSQL persistence, secure Telegram initData verification, production and upkeep simulation, armies, movement, battles, diplomacy, trade, and bot launch configuration remain to be implemented.