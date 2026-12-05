# Donuts Maman 🍩

A simple phone app for a home donut business in Sidi Bel Abbès. It takes orders, tracks money in and out, works out what each donut really costs, and keeps everything in a Google Sheet shared by every phone.

**Live app:** https://ranitayer.github.io/donuts-maman/

The app is in French, pure black (AMOLED) with an orange accent, and uses as little text as possible. It is built for one person: Maman.

---

## What it does

| Screen | What's on it |
|---|---|
| **Accueil** | Money ring (delivered orders only, % of the monthly goal), today's box, the week, and notifications for orders due soon. Swipe up for the orders of each day. |
| **+ Nouvelle commande** | Tap donuts to add them, then Remise, Livraison gratuite, Retrait, the customer (name and phone required, address optional), and the day and hour. |
| **Panier** | The donuts on sale (photo, price, colour) with a recipe ticket showing cost, price and profit per donut. Below it, "Mes ingrédients": tap the ingredients you bought, set how many, then tap the basket to add them to Dépenses. Hold an ingredient to edit it. |
| **Portefeuille** | Sales, expenses and profit by day, week, month or year. Also best sellers, real profit after ingredients, discounts, free deliveries, best weekday and unsold donuts. |
| **Réglages** | Delivery fee, free-delivery threshold, monthly goal, opening hours, days off, which discount buttons to show, and the Google Sheets status. |

### Money rules
- Only orders marked **Livrée** count as money.
- **Delivery paid by the customer:** the 200 DA goes to the delivery person, so it is not counted as profit.
- **Free delivery:** we pay the delivery person, so 200 DA is added to Dépenses.
- **Retrait (pickup):** no delivery fee by default. If you turn **Frais 200 DA** on, the customer pays it and you keep it as profit.
- Ingredient costs use the prices from the day each order was sold, so later price rises don't change old profits.
- An ingredient saved in the form is only a *reference* (price and how many donuts it makes). It becomes money spent only when you buy it with the basket.

---

## How it's built

```
index.html            the whole app: HTML, CSS and JS in one file
sw.js                 service worker: always fetches the newest files, uses the saved copy only offline
manifest.webmanifest  makes it installable (home screen icon, full screen)
icons/                app icon (icon.svg plus 180, 192 and 512 px PNGs)
google-sheets/Code.gs the Google Apps Script that reads and writes the Sheet
```

- **No framework, no build step, no dependencies.** Edit `index.html` and push.
- **Hosting:** GitHub Pages, from the `main` branch. A push is live in about a minute, and open phones reload themselves (never while an order is being typed).
- **Data:** everything is saved on the phone first (localStorage), then synced to a Google Sheet through the Apps Script web app. The Sheet is the source of truth.

### Sheet tabs (one per table in `Code.gs`)

| Tab | Holds |
|---|---|
| Commandes | Orders |
| Dépenses | Expenses, and ingredient references (category `Référence`) |
| Invendus | Unsold donuts per day |
| Donuts | The menu: name, price, colour, photo (small webp, stored as text in a cell) |
| Réglages | One row per setting |

Script actions: `add`, `status`, `update`, `delete`, `list`, `url`.

### Connecting a phone
Open this link once in the browser where the app is installed:

```
https://ranitayer.github.io/donuts-maman/#connect=<deployment id>.<secret code>
```

The phone remembers the connection. The link is shared privately, never here.

### Updating the Apps Script
1. Edit `google-sheets/Code.gs`. Keep the `COLLE_TON_CODE_ICI` placeholder in this copy.
2. Copy the change into the real script (via `clasp` or Extensions → Apps Script), where the real code lives.
3. Redeploy the **same** deployment (`clasp update-deployment <id>`, or Manage deployments → Edit → New version). A *new* deployment changes the URL and disconnects every phone.

---

## ✅ Do

- **Test on a phone-sized screen** (about 375–412 px wide) before pushing. Maman uses a Samsung A17.
- **Keep it simple and French.** Use short labels and big buttons, and show the result instead of explaining it.
- **Save on the phone first, then sync.** An order must never be lost because the phone is offline.
- **Add new Sheet columns at the end** of a table in `Code.gs`. The script widens the header row by itself.
- **Read the current row with `fresh()`** before editing or deleting it, because a sync can replace the row objects in the middle of an edit.
- **Make photos transparent PNGs** of the donut alone. The app crops each one to the donut so they all look the same size.
- **Open the app on every phone after a big change** so they all run the new version before anyone edits data.

## ❌ Don't

- **Never commit the secret code.** `Code.gs` in this repo must keep `COLLE_TON_CODE_ICI`. The code is the only lock on the Sheet. Check before every push:
  ```bash
  ! git grep -qF "<secret code>" $(git write-tree) && echo safe
  ```
- **Never commit customer data, the Sheet link or the Sheet ID.** This repo is public. The app asks the script for the Sheet link and keeps it only on the phone.
- **Don't show expected money for future days.** Future days show booked orders and donuts only.
- **Don't add a framework, a build step or npm packages.** One file is the point.
- **Don't make a new Apps Script deployment.** Update the existing one, or every phone loses its connection.
- **Don't delete rows by hand in the Sheet while a phone is editing.** Use the app's delete buttons, which sync cleanly.
- **Don't put commas or quotes in donut names.** Orders store items as `"3 Choco, 2 Fraise"`.

---

## Ideas for later
- **Pub:** record Facebook and Instagram ad spend, ask "how did they find us?" on each order, and add the ad cost per donut to the recipe ticket.
- **Payée status:** separate from Livrée.
- **WhatsApp button:** on each order.
- **"À préparer aujourd'hui" list and ingredient stock alerts.**
