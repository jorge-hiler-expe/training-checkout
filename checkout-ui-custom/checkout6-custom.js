/*
 * VTEX IO Training · Session 7 workshop · checkout6-custom.js
 *
 * The checkout is the legacy SPA (Knockout.js + jQuery), not Store Framework:
 * no React, no blocks, no messages builder. This file is served at
 * /files/checkout6-custom.js, concatenated with the same file of every other
 * installed app that uses the checkout-ui-custom builder, so the code lives in
 * its own IIFE and fails silently.
 */

/* ------------------------------------------------------------------ */
/* Gift form saved in customData (sirena-gift)                        */
/* ------------------------------------------------------------------ */
// WORKSHOP · Bloque 4: giftForm, in its own IIFE.
// App sirena-gift, fields isGift, recipientName, recipientEmail, giftMessage
// (all strings). Plain JavaScript, no bundler.
;(function giftForm() {
  // TODO (WORKSHOP · Bloque 4)
  // - Once, when the DOM is ready: the delegated events of the form, and one
  //   vtexjs.checkout.getOrderForm() (the first orderForm comes with customData: null).
  // - orderFormUpdated.vtex, handler 1: draw (or insert again) the
  //   "Es para regalo" form on the cart step (#/cart), restoring the saved
  //   values without overwriting what the shopper is typing or has not saved.
  // - orderFormUpdated.vtex, handler 2: copy the gift mode of the store
  //   (localStorage sirena.giftMode) to the cart if it has no isGift yet,
  //   only after the full orderForm has arrived, ignoring the echo of its own write.
  // - checkoutRequestBegin.vtex / checkoutRequestEnd.vtex: loading state.
  // - hashchange: draw the form again when the shopper is back on #/cart.
})()
