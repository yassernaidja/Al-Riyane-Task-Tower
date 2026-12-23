# Alriyane Task Tower

Daily task tower for an ESP32-C3 SuperMini and a WS2812B LED strip. The desk uses the same Alriyane Digital look: Figtree, Fraunces, Noto Kufi Arabic, IBM Plex Mono, paper background, and purple controls.

This GitHub version has no login page. The first run creates a new API token in `data/store.json`. That file stays local and is not committed.

## Run the desk

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Copy the API token from Settings or API. The ESP32 and other systems send that token on `/api/v1`.

## Hardware

| SuperMini | Connection |
| --- | --- |
| GPIO10 | WS2812B DIN through 330 Ω |
| GPIO4 | Desk button, other side to GND |
| GND | LED GND and button GND |
| 5V supply | WS2812B 5V |

Keep GPIO8 free. It is the onboard blue LED. Power more than a few LEDs from a 5V supply, and join that supply ground to the SuperMini.

## First flash

1. Build and pack firmware: `npm run firmware` then `npm run firmware:pack`.
2. Open the Flash page in Chrome or Edge.
3. Plug in the SuperMini, press **Connect SuperMini**, pick the board, then press **Flash board**.
4. Join Wi-Fi `Alriyane-Tower` / `tower1234`.
5. Enter your Wi-Fi, the desk address, and the API token from Settings.

## Day flow

This first tower is one task and 16 cells.

1. Put one button between GPIO4 and GND.
2. Press **Run the 16 cells** on Today, or press the desk button.
3. All 16 cells turn amber while the task is in progress, then green when it is done.
4. Press again to reset. The tower polls `/api/v1/tower`.

The desk button can also call `POST /api/v1/task/press`.

## API

Send `Authorization: Bearer <token>`.

- `GET /api/v1/health`
- `GET /api/v1/tower`
- `GET /api/v1/tasks`
- `POST /api/v1/day/start`
- `POST /api/v1/task/press`
- `PATCH /api/v1/tasks/:id` with `{ "status": "todo" | "progress" | "done" }`
