/* =====================================================================
   PULSAR STORE — data layer, Tebex integration and cart state
   ---------------------------------------------------------------------
   Drop your Tebex Headless API public token into TEBEX.token and the
   site will pull live categories/packages and build a real basket +
   checkout link. With no token it runs on the demo catalogue below.
   ===================================================================== */
(function (global) {
  'use strict';

  /* ---------------- config ---------------- */
  const TEBEX = {
    // Public webstore token from Tebex → Developers → Headless API
    token: '',                                   // e.g. 't66x-1a2b3c...'
    api: 'https://headless.tebex.io/api',
    // Where Tebex sends the player back after payment
    completeUrl: global.location.origin + '/?checkout=complete',
    cancelUrl: global.location.origin + '/?checkout=cancelled'
  };

  const SERVER_IP = 'play.pulsar.gg';
  const CURRENCY = 'USD';
  const PROMOS = { PULSAR10: 0.10, SEASON7: 0.15, WELCOME5: 0.05 };

  /* ---------------- demo catalogue ---------------- */
  const CATEGORIES = [
    { id: 'all',       name: 'All packages', icon: '✦' },
    { id: 'ranks',     name: 'Ranks',        icon: '👑' },
    { id: 'crates',    name: 'Crates & keys',icon: '🎁' },
    { id: 'coins',     name: 'Coins',        icon: '🪙' },
    { id: 'cosmetics', name: 'Cosmetics',    icon: '✨' },
    { id: 'bundles',   name: 'Bundles',      icon: '📦' }
  ];

  const PRODUCTS = [
    { id:'r-nova',  cat:'ranks', name:'Nova Rank', emoji:'🌟', color:'#22e3ff', price:9.99,
      tag:'', desc:'The starter upgrade — coloured chat, /kit nova and a queue skip.',
      perks:['Coloured chat','/kit Nova','Queue priority'],
      long:'Nova is the perfect first step. You get a coloured name tag everywhere, a weekly kit, priority in the join queue and 2 extra home slots.' },

    { id:'r-pulse', cat:'ranks', name:'Pulse Rank', emoji:'⚡', color:'#6b5bff', price:24.99, was:29.99,
      tag:'best', desc:'Our most popular rank. Particle trail, /fly in hubs and 3× crate luck.',
      perks:['Particle trail','/fly in hubs','3× crate luck','8 homes'],
      long:'Pulse unlocks the fun stuff: a glowing particle trail that follows you, flight in every hub world, tripled crate luck and access to the Pulse-only cosmetics vault.' },

    { id:'r-titan', cat:'ranks', name:'Titan Rank', emoji:'👑', color:'#ff4d9d', price:49.99,
      tag:'hot', desc:'Top tier. Every perk we have, plus a monthly crate drop forever.',
      perks:['All Pulse perks','Monthly crate drop','Custom prefix','Titan Discord role'],
      long:'Titan is the ceiling. Everything from every lower rank, a custom prefix you pick yourself, a private Discord channel and an automatic crate drop every month for as long as the server lives.' },

    { id:'c-mystery', cat:'crates', name:'Mystery Crate ×5', emoji:'🎁', color:'#ffc857', price:7.49,
      tag:'', desc:'Five spins on the mystery table. Guaranteed one rare or better.',
      perks:['5 keys','1 rare guaranteed','Tradeable'],
      long:'Each key spins the mystery table: cosmetics, coins, gear and a small chance at a legendary pet. One rare-or-better drop is guaranteed per five keys.' },

    { id:'c-legend', cat:'crates', name:'Legendary Crate ×3', emoji:'💎', color:'#7dff9b', price:16.99, was:19.99,
      tag:'', desc:'Three legendary keys — the only source of seasonal pets.',
      perks:['3 legendary keys','Seasonal pet pool','Never re-released'],
      long:'The legendary table only contains rare and above. It is the sole source of the Season 7 pet line, which is removed permanently when the season ends.' },

    { id:'m-1k',  cat:'coins', name:'1,000 Coins', emoji:'🪙', color:'#ffc857', price:4.99,
      tag:'', desc:'Server currency for the auction house and player shops.',
      perks:['Instant balance','Tradeable'],
      long:'Coins are the shared economy currency across every PULSAR gamemode. Spend them at the auction house, in player shops or on the rotating cosmetic rotation.' },

    { id:'m-5k',  cat:'coins', name:'5,500 Coins', emoji:'💰', color:'#ff4d9d', price:19.99, was:24.95,
      tag:'best', desc:'10% bonus coins included — the best value tier.',
      perks:['+500 bonus','Instant balance','Tradeable'],
      long:'Same coins, better rate. You get 5,000 base plus a 500-coin bonus applied automatically at delivery.' },

    { id:'m-15k', cat:'coins', name:'15,000 Coins', emoji:'🏦', color:'#6b5bff', price:49.99,
      tag:'', desc:'Whale tier. 25% bonus and a free legendary key.',
      perks:['+3,000 bonus','Free legendary key','Instant balance'],
      long:'The largest bundle we sell. 12,000 base coins, a 3,000-coin bonus and one legendary key thrown in.' },

    { id:'s-trail', cat:'cosmetics', name:'Aurora Trail', emoji:'🌈', color:'#22e3ff', price:5.99,
      tag:'new', desc:'A shifting aurora ribbon that follows you everywhere.',
      perks:['Works in all worlds','Toggleable','Permanent'],
      long:'A hand-tuned particle ribbon that shifts through the aurora palette as you move. Toggle it any time with /trail.' },

    { id:'s-pet', cat:'cosmetics', name:'Void Drake Pet', emoji:'🐉', color:'#6b5bff', price:12.99,
      tag:'hot', desc:'A hovering drake companion with an idle animation set.',
      perks:['Follows you','5 emotes','Name it yourself'],
      long:'The Void Drake hovers just behind your shoulder, reacts when you mine or fight and can be renamed. Includes five emote animations.' },

    { id:'s-cape', cat:'cosmetics', name:'Nebula Cape', emoji:'🧣', color:'#ff4d9d', price:6.99,
      tag:'', desc:'An animated cape with a slow-drifting starfield texture.',
      perks:['Animated texture','Permanent','Season-agnostic'],
      long:'A 32-frame animated cape showing a drifting nebula. Works on every skin and never expires.' },

    { id:'b-starter', cat:'bundles', name:'Starter Bundle', emoji:'📦', color:'#7dff9b', price:14.99, was:22.97,
      tag:'best', desc:'Nova rank + 1,000 coins + 5 mystery keys, 35% off.',
      perks:['Nova rank','1,000 coins','5 mystery keys'],
      long:'Everything a new player needs, bundled at a 35% discount versus buying the three items separately.' },

    { id:'b-season', cat:'bundles', name:'Season 7 Pass', emoji:'🎫', color:'#22e3ff', price:29.99,
      tag:'new', desc:'90 days of rewards, weekly crates and the seasonal cosmetic line.',
      perks:['Weekly crate','Seasonal cosmetics','2× XP for 90 days'],
      long:'The Season 7 pass drips rewards every week for 90 days: crates, exclusive cosmetics, a permanent title and doubled XP for the whole season.' },

    { id:'b-ultimate', cat:'bundles', name:'Ultimate Bundle', emoji:'🚀', color:'#ff4d9d', price:79.99, was:114.95,
      tag:'hot', desc:'Titan rank, 15k coins, the season pass and every cosmetic.',
      perks:['Titan rank','15,000 coins','Season 7 pass','All cosmetics'],
      long:'The everything box. Titan rank, the largest coin bundle, the Season 7 pass and every cosmetic currently in the store — for 30% less than buying them apart.' }
  ];

  const RANKS = [
    { name:'Nova',  icon:'🌟', price:9.99,  color:'#22e3ff', power:25, id:'r-nova',
      perks:['Coloured chat','Weekly /kit Nova','Queue priority','2 extra homes'], meta:'~640 players own this' },
    { name:'Pulse', icon:'⚡', price:24.99, color:'#6b5bff', power:60, id:'r-pulse', featured:true,
      perks:['Everything in Nova','Particle trail','/fly in all hubs','3× crate luck','8 homes'], meta:'~1,900 players own this' },
    { name:'Titan', icon:'👑', price:49.99, color:'#ff4d9d', power:88, id:'r-titan',
      perks:['Everything in Pulse','Monthly crate drop','Custom prefix','Private Discord','16 homes'], meta:'~410 players own this' },
    { name:'Ascend',icon:'🌌', price:99.99, color:'#7dff9b', power:100, id:'b-ultimate',
      perks:['Everything in Titan','Name in the hub leaderboard','Beta access to new modes','Lifetime cosmetics'], meta:'Limited — 100 slots' }
  ];

  const REVIEWS = [
    { n:'Kaelen',   h:'Titan since 2024', s:5, t:'Bought the Titan rank at 2am and the perks were live before I alt-tabbed back to the game. Genuinely instant.' },
    { n:'mikroWav', h:'Pulse rank',       s:5, t:'Support answered on Discord in about three minutes when my coins looked missing. Turned out I was on the wrong server. Still helped.' },
    { n:'Sofia_R',  h:'Season 7 pass',    s:5, t:'The pass pays for itself in about two weeks if you play daily. Weekly crates are actually good, not filler.' },
    { n:'brnt',     h:'Ultimate bundle',  s:5, t:'Best value on the store by a distance. Worked out ~30% cheaper than buying the pieces one by one.' },
    { n:'Nyx',      h:'Cosmetics',        s:4, t:'Aurora trail is gorgeous. Only note is I wish there were more colour variants — hopefully next season.' },
    { n:'Oskar V.', h:'Nova rank',        s:5, t:'Started with Nova to test the store, upgraded to Pulse the same evening. Checkout was two clicks with Apple Pay.' },
    { n:'lunaqt',   h:'Coins',            s:5, t:'Coins landed instantly and the auction house is actually active, so they were useful straight away.' },
    { n:'Deniz',    h:'Legendary crates', s:5, t:'Pulled the seasonal pet on the second key. Odds are published on the site which I really appreciate.' }
  ];

  const FAQS = [
    { q:'How fast is delivery?', a:'Automatically, in about 9 seconds on average. Our plugin polls Tebex continuously — as soon as the payment clears, the package is granted. If you were offline it applies the moment you next join.' },
    { q:'Do I need an account on this site?', a:'No. Enter the username you play with, pay, and the package is bound to that account. There is nothing to register and no password to forget.' },
    { q:'Which payment methods work?', a:'Credit and debit cards, PayPal, Apple Pay, Google Pay, iDEAL, Klarna, SEPA and 40+ regional methods, depending on your country. Everything is handled on Tebex\'s PCI-compliant checkout — we never see your card details.' },
    { q:'Can I get a refund?', a:'Yes, within 24 hours of purchase if the package was not delivered or was delivered incorrectly. Open a ticket in our Discord with your transaction ID and we will sort it out. Chargebacks result in a permanent ban, so please talk to us first.' },
    { q:'Are ranks permanent?', a:'Ranks and cosmetics are permanent and carry across every PULSAR gamemode, including new ones we launch later. The Season Pass is the one exception — it runs for 90 days, though the cosmetics it grants are kept forever.' },
    { q:'I bought something and nothing happened.', a:'First check you typed the right username, then rejoin the server once. If it still has not landed after five minutes, open a ticket with your transaction ID — the fix usually takes a couple of minutes.' },
    { q:'Can I gift a package to a friend?', a:'Yes. At checkout, enter your friend\'s username instead of your own and the package is delivered to their account. Nothing else is needed.' }
  ];

  /* ---------------- cart ---------------- */
  const KEY = 'pulsar.cart.v1';
  let items = load();
  let promo = null;
  const listeners = [];

  function load () {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { return []; }
  }
  function save () {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {}
    listeners.forEach(function (fn) { fn(items); });
  }

  const Cart = {
    items: function () { return items.slice(); },
    count: function () { return items.reduce(function (n, i) { return n + i.qty; }, 0); },
    subtotal: function () { return items.reduce(function (n, i) { return n + i.price * i.qty; }, 0); },
    discount: function () { return promo ? Cart.subtotal() * promo.rate : 0; },
    total: function () { return Math.max(0, Cart.subtotal() - Cart.discount()); },
    promo: function () { return promo; },
    add: function (product, qty) {
      const q = qty || 1;
      const found = items.filter(function (i) { return i.id === product.id; })[0];
      if (found) { found.qty = Math.min(99, found.qty + q); }
      else {
        items.push({ id:product.id, name:product.name, price:product.price,
                     emoji:product.emoji, color:product.color, cat:product.cat, qty:q });
      }
      save();
      return true;
    },
    setQty: function (id, qty) {
      const it = items.filter(function (i) { return i.id === id; })[0];
      if (!it) return;
      it.qty = Math.max(1, Math.min(99, qty));
      save();
    },
    remove: function (id) {
      items = items.filter(function (i) { return i.id !== id; });
      save();
    },
    clear: function () { items = []; promo = null; save(); },
    applyPromo: function (code) {
      const key = String(code || '').trim().toUpperCase();
      if (PROMOS[key]) { promo = { code:key, rate:PROMOS[key] }; save(); return promo; }
      return null;
    },
    onChange: function (fn) { listeners.push(fn); }
  };

  /* ---------------- Tebex Headless API ---------------- */
  const Tebex = {
    enabled: function () { return !!TEBEX.token; },

    /** Pull live categories + packages; returns null when unconfigured/offline. */
    fetchCatalogue: async function () {
      if (!Tebex.enabled()) return null;
      try {
        const res = await fetch(TEBEX.api + '/accounts/' + TEBEX.token + '/categories?includePackages=1');
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const json = await res.json();
        const cats = [{ id:'all', name:'All packages', icon:'✦' }];
        const prods = [];
        (json.data || []).forEach(function (c) {
          const cid = 'c' + c.id;
          cats.push({ id:cid, name:c.name, icon:'✦' });
          (c.packages || []).forEach(function (p) {
            prods.push({
              id: String(p.id),
              cat: cid,
              name: p.name,
              emoji: '📦',
              color: '#6b5bff',
              price: Number(p.total_price != null ? p.total_price : p.base_price) || 0,
              was: p.discount ? Number(p.base_price) : undefined,
              desc: stripTags(p.description || '').slice(0, 130),
              long: stripTags(p.description || ''),
              perks: [],
              tag: ''
            });
          });
        });
        return { categories: cats, products: prods };
      } catch (e) {
        console.warn('[PULSAR] Tebex catalogue unavailable, using demo data:', e.message);
        return null;
      }
    },

    /** Create a basket, push every cart line into it, return the checkout URL. */
    createCheckout: async function (username) {
      if (!Tebex.enabled()) return null;
      const base = TEBEX.api + '/accounts/' + TEBEX.token;
      const bres = await fetch(base + '/baskets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username || undefined,
          complete_url: TEBEX.completeUrl,
          cancel_url: TEBEX.cancelUrl,
          complete_auto_redirect: true
        })
      });
      if (!bres.ok) throw new Error('Could not create basket (HTTP ' + bres.status + ')');
      const basket = (await bres.json()).data;

      for (const it of items) {
        await fetch(TEBEX.api + '/baskets/' + basket.ident + '/packages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ package_id: Number(it.id), quantity: it.qty })
        });
      }
      if (promo) {
        await fetch(TEBEX.api + '/accounts/' + TEBEX.token + '/baskets/' + basket.ident + '/coupons', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ coupon_code: promo.code })
        }).catch(function () {});
      }
      return basket.links && basket.links.checkout;
    }
  };

  function stripTags (html) {
    const d = document.createElement('div');
    d.innerHTML = html;
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function money (n) {
    return new Intl.NumberFormat('en-US', { style:'currency', currency:CURRENCY }).format(n);
  }

  global.PULSAR = {
    TEBEX: TEBEX, SERVER_IP: SERVER_IP,
    CATEGORIES: CATEGORIES, PRODUCTS: PRODUCTS,
    RANKS: RANKS, REVIEWS: REVIEWS, FAQS: FAQS,
    Cart: Cart, Tebex: Tebex, money: money
  };
})(window);
