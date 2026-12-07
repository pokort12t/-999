# REVENOR — Королі та Лорди

Browser-based medieval online strategy.

## Run locally
Requires Node.js 20+.

```bash
npm install
npm start
```

Open http://localhost:3000.

## Deploy on Render
- Repository: pokort12t/-999
- Branch: main
- Root Directory: leave blank
- Build Command: npm install
- Start Command: npm start
- Environment: Node

## Development and tests
- Run `npm test` to check the server and embedded browser script syntax.
- The browser uses a local player ID stored in the browser's local storage.

## Prototype features
- Responsive browser interface
- Shared world map with 13 regions (city data currently exists for 12)
- Server-side kingdom founding and region ownership
- Starting resources
- Four buildable structures with resource costs
- Shared event chronicle

## Important limitations
- The 13th region is present on the map, but its city names and map coordinates have not yet been supplied, so its city-level gameplay is incomplete.
This is an early prototype, not the complete game. World data currently lives in server memory and resets when the server restarts or redeploys. Player identity currently uses a browser-local ID. PostgreSQL persistence, production and upkeep simulation, armies, movement, battles, diplomacy, and trade remain to be implemented.