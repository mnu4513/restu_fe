# Restu storefront (Next.js)

Customer site, admin dashboard and rider app for the Restu kitchen & pantry.

## Run it

```bash
npm install
cp .env.example .env      # point NEXT_PUBLIC_API_URL at the API
npm run dev               # http://localhost:3000
```

## What's where

| Area | Routes |
|---|---|
| Storefront | `/` home, `/food` menu, `/store` pantry, `/item/[id]` product page |
| Checkout | `/cart` (address, pay online with Razorpay or cash on delivery, kitchen note) |
| Customer account | `/orders` live tracking, `/orders/[id]` detail, cancel and invoice, `/address`, `/profile` |
| Sign in | `/login`, `/register` (email code), `/forgot-password` |
| Admin (`role: admin`) | `/admin` overview, `/admin/orders`, `/admin/menu`, `/admin/users` |
| Rider (`role: delivery`) | `/delivery`, `/delivery/orders`, `/delivery/orders/[id]` |

- Pages choose a layout with `Page.layout = "admin" | "delivery" | "bare"` (default is the storefront layout).
- Design tokens (colours for light and dark mode) live in `styles/globals.css`; Tailwind maps them in `tailwind.config.js`.
- Restaurant hours and contact details for the footer are in `lib/site.js`.
- Live order updates come over Socket.IO (`context/SocketContext.js`); admins hear a chime for new orders.
