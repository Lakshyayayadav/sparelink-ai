# SpareLink AI

**Find the part. Restart the line.** An industrial spare-parts marketplace for factories in the Nagpur, Butibori and MIHAN belt.

## Problem Statement

**The Missing Spare Part.** When a machine breaks down, the part it needs is often already on a shelf a few kilometres away, but nobody knows it is there.

- **No visibility:** stock is recorded in notebooks, spreadsheets and WhatsApp messages.
- **Slow search:** maintenance teams phone dealers one by one while the line stands still.
- **Wrong-part risk:** 6205, 6205-2RS, 6205-ZZ and 6305 look alike but are not the same part.

## Solution

SpareLink AI turns a plain-language request into a tracked enquiry with nearby suppliers.

1. **Describe the part**, for example: *"Bearing for conveyor gearbox, 25 mm bore, urgent"*.
2. **The matching engine reads the request** and picks out category, model, brand, size, quantity and urgency.
3. **Results are split into exact matches and alternatives**, each with the reasons it matched, price, stock and distance.
4. **Compare suppliers and send an enquiry** to one supplier, or broadcast it to the top matches.
5. **Suppliers reply with a quote**, and the buyer tracks the request until it is fulfilled.

There are separate workspaces for factories, suppliers and the network admin, plus a sourcing assistant, a supplier map and stock management.

**What to know about this prototype**

- Suppliers, stock and prices are simulated demo data.
- Matching is a rule-based engine that runs in the browser. It does not call an AI model.
- Photo search reads the file name only, not the image.
- Data is saved in one browser. Use the same browser for the factory, supplier and admin roles.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, vanilla JavaScript |
| Matching engine | Custom rule-based parser and scorer (`js/lib/ai.js`) |
| Data storage | Browser `localStorage` (`js/lib/store.js`) |
| Map | Custom SVG |
| Build tool | Vite 5 |

No backend, API keys or environment variables are needed.

## How to Run

**Quick way:** double-click `index.html`. No installation is needed.

**With Node.js** (version 20 or newer), from the project folder:

```bash
npm ci
npm run dev
```

Open http://localhost:5173

**Production build:**

```bash
npm run build
npm run preview
```

The finished site is written to `dist/`.

**Demo logins** (password for all: `demo1234`)

| Role | Email |
|---|---|
| Factory | `factory@demo.in` |
| Supplier | `supplier@demo.in` |
| Admin | `admin@demo.in` |

**Two-minute demo:** sign in as Factory, click **Run urgent bearing demo**, send an enquiry, choose **Switch to supplier demo**, send a quote, then use **Factory view** in the sidebar to see it.

## Live Link

`https://YOUR-PROJECT.vercel.app` *(replace after deployment)*
