# PULSAR — custom Tebex store front-end

A zero-dependency, zero-build storefront for a Tebex webstore. Dark space theme,
heavy on interaction: animated starfield, custom cursor, magnetic buttons, 3D tilt
product cards, fly-to-cart, scroll reveals, scramble text, live purchase feed and a
full cart drawer with promo codes and Tebex Headless checkout.

```
index.html        markup
css/styles.css    all styling (design tokens at the top)
js/store.js       catalogue data, cart state, Tebex Headless API client
js/main.js        every animation and interaction
```

Open `index.html` in a browser, or serve it: `python3 -m http.server 8080`.

## Connect it to your Tebex store

1. Tebex control panel → **Developers → Headless API**, copy the public webstore token.
2. Paste it into `js/store.js`:

```js
const TEBEX = {
  token: 't66x-your-token-here',
  api: 'https://headless.tebex.io/api',
  completeUrl: location.origin + '/?checkout=complete',
  cancelUrl:   location.origin + '/?checkout=cancelled'
};
```

With a token set, the grid is populated from your live categories and packages, and
**Checkout securely** creates a real basket, pushes every cart line into it, applies
the coupon if one was entered, and redirects to Tebex's hosted checkout. Returning to
`/?checkout=complete` fires the success state and clears the cart.

With no token the site runs on the demo catalogue in `js/store.js` and checkout is
simulated — useful for design work before the store goes live.

## Editing content

Everything editable lives at the top of `js/store.js`:

| Constant | What it controls |
| --- | --- |
| `SERVER_IP` | The copy-to-clipboard server address |
| `PROMOS` | Local promo codes and their discount rate (demo mode only — real coupons are validated by Tebex) |
| `CATEGORIES` / `PRODUCTS` | Demo catalogue: name, emoji, accent colour, price, `was` price, `tag` (`hot` / `best` / `new`), perks |
| `RANKS` | The rank comparison cards; `power` drives the animated meter, `id` links the button to a package |
| `REVIEWS`, `FAQS` | Testimonial rail and accordion |

Brand colours, radii and fonts are CSS custom properties in `:root` at the top of
`css/styles.css` — change `--c1` … `--c4` and the whole site re-themes.

## Interactions

Starfield canvas with cursor repulsion, parallax and shooting stars · preloader with
progress ring · custom cursor with contextual labels · magnetic buttons · sticky header
that hides on scroll-down · animated nav pill with scroll-spy · scroll progress bar ·
staggered scroll reveals · text scramble · animated counters and meters · bento cards
with spotlight + 3D tilt · product cards with tilt, glare and quick-view modal ·
category filter with transition · debounced search plus a ⌘K / `/` search overlay ·
fly-to-cart arc · cart drawer with quantity stepper and promo codes · confetti on
checkout · live purchase toasts · animated uptime strip · FAQ accordion · full-screen
mobile menu with a circular clip reveal.

`prefers-reduced-motion` is respected throughout — all of the above degrades to a
static, fully usable page.
