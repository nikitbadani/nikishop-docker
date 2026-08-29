# Corner Market — React frontend

A rebuilt React frontend for your Flask `app.py`. Drop this in, `npm install`, `npm run dev`.

## What was actually broken

The "duplicate apples / quantity glitch" wasn't a backend bug — your Flask
`/api/cart/*` routes are correct (the `cart` table upserts by `customer_id +
item_name`, so there's only ever one row per item on the server). The bug
was on the frontend: the old React code kept its **own local counter** for
quantity in more than one place (store card, cart page), and updated those
counters by guessing ("just add 1 to what I already had locally") instead of
trusting what the server sent back. Once those local copies drifted out of
sync with the real database row, you'd see "ghost" quantities and duplicate
lines that didn't match reality.

**The fix:** one shared `CartContext` (`src/context/CartContext.jsx`) is now
the *only* place cart data lives. Every screen — the store grid, the item
popup, and the cart page — reads quantity from it via `getQuantity(name)`
instead of keeping a local `useState` counter. Every mutation (`addToCart`,
`increment`, `decrement`) calls the backend and then **replaces** the local
cart with exactly what Flask returns — never merges, never appends. A
per-item "pending" flag also blocks a second click from firing before the
first request finishes, which is the other common cause of runaway counts.
Because there's one cart object instead of three, the store page, the popup,
and the cart page can't ever disagree with each other again.

## How the cart control behaves now

- Quantity 0 → button reads **"Add to cart"**.
- Click it → adds 1 and the button turns into a `− 1 +` stepper.
- `+` / `−` on that stepper hit `/api/cart/update` directly and reflect
  everywhere immediately (store card, item popup, cart page all share state).
- `−` back down to 0 → the stepper reverts to "Add to cart" again.
- Clicking a product card (not the stepper itself) opens a detail popup with
  the same stepper, so you can add/remove from the popup too — same shared
  state, so nothing gets out of sync.

## Project layout

```
src/
  api/client.js          fetch wrapper (adds credentials + JSON handling)
  context/
    AuthContext.jsx       login/register/logout/session check
    CartContext.jsx       <-- the fix. Single source of truth for cart state.
  components/
    Navbar.jsx             top nav with live cart count
    ProductCard.jsx         store grid tile
    ProductModal.jsx        "mini popup" detail view
    QuantityStepper.jsx     the one +/- / Add-to-cart control, reused everywhere
    CartItem.jsx             a row in the cart page
    ProtectedRoute.jsx       redirects to /login if not authenticated
    Spinner.jsx
  pages/
    StorePage.jsx, CartPage.jsx
    LoginPage.jsx, RegisterPage.jsx
    ShippingPage.jsx, CheckoutPage.jsx, SuccessPage.jsx
    ProfilePage.jsx, OrderHistoryPage.jsx
  utils/icons.js           deterministic emoji per product name (no image assets needed)
  App.jsx, main.jsx, index.css, App.css
```

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and set `VITE_API_URL` if your Flask API
   isn't on `http://localhost:5000`.
3. `npm run dev` — Vite serves on `http://localhost:5173`, which is already
   the origin your `app.py` whitelists in `CORS(...)`.
4. Make sure Flask is running (`python app.py`) so `/api/*` calls resolve.

Cookies: the app calls `fetch` with `credentials: 'include'` on every
request, matching `supports_credentials=True` in your Flask CORS config, so
the session cookie set by `/api/login` will be sent on subsequent requests
without any extra config.

## Design (v2)

- **Colors**: white/gray surfaces, one professional blue accent (`--accent`
  in `src/index.css`) used only for primary actions, active states, and
  focus rings — never as a background color.
- **Type**: Inter everywhere (headings included) instead of a separate
  display face — IBM Plex Mono is kept only for prices/quantities, so
  numbers line up like a ledger.
- **Icons**: [lucide-react](https://lucide.dev) throughout — no emoji.
- **Motion**: cart drawer slides in from the right, the account dropdown
  fades/scales in, product cards lift slightly on hover, buttons give a
  small press-down on click.

## Product images

Emoji icons are gone. `src/components/ProductImage.jsx` renders the
inventory row's `image_url` as a real `<img>`, and falls back to a clean
line-icon placeholder if `image_url` is empty or the URL fails to load —
so you can add images to products incrementally without breaking anything.

**Backend migration** (run once against your database):

```sql
ALTER TABLE inventory ADD COLUMN image_url VARCHAR(500) NULL;
```

**Two ways to fill it in:**

1. **Host images yourself** — drop image files into `static/products/` next
   to your Flask `app.py` (Flask serves anything in `static/` automatically
   at `/static/...`), then:
   ```sql
   UPDATE inventory SET image_url = '/static/products/apple.jpg' WHERE item_name = 'Apple';
   ```
   Since the frontend calls the API at `VITE_API_URL` (e.g.
   `http://localhost:5000`), the browser will resolve that path against
   your API origin correctly as long as the URL you store is either
   absolute (`http://localhost:5000/static/products/apple.jpg`) or you
   proxy `/static` the same way the API is proxied. Absolute URLs are the
   simplest choice while you're developing locally.

2. **Use any hosted image URL** (a CDN link, an S3/Cloudinary URL, etc.) —
   just paste the full `https://...` URL into that same column. No frontend
   changes needed either way.

## Guest browsing

`/api/store` no longer requires a session — anyone can view the inventory.
`StorePage` shows a welcome banner with Sign up / Log in buttons when
`useAuth().isAuthenticated` is false, and `QuantityStepper` renders a
"Sign up to buy" button instead of a working +/- control for guests, so
they're routed to `/register` instead of hitting a cart endpoint that would
just 401.

## Cart drawer vs. cart page

Clicking the cart icon in the navbar toggles a slide-in sidebar
(`CartDrawer.jsx`, state lives in `UIContext.jsx`) with the same shared
`CartContext` data as everywhere else. Its "View full cart" button routes
to the existing full `/cart` page (`CartPage.jsx`) — both read from the one
cart context, so they can never disagree.

## Account menu

Clicking the name/avatar on the right opens a dropdown (`UserMenu.jsx`)
with **Past orders** (`/orders`), **Edit profile** (`/profile` — email),
**Edit account** (`/account` — username + password, new page), and **Sign
out**. There's no separate always-visible sign-out button anymore.

## Extending

Everything in `app.py` has a corresponding page (store, cart, checkout,
shipping, success, profile, account, order history, login/register).
