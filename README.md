# training-checkout (session 7 workshop)

Checkout customization as code: an IO app with the `checkout-ui-custom` builder.
It holds only the starting point of the session 7 workshop: the "Es para regalo" form in the cart.

```
checkout-ui-custom/
├── checkout6-custom.js    Served at /files/checkout6-custom.js
└── checkout6-custom.css   Served at /files/checkout6-custom.css
```

## Workshop · Bloque 4: gift form

Look for `WORKSHOP · Bloque 4` in `checkout6-custom.js` and `checkout6-custom.css`:
the `giftForm` IIFE has the list of what to build, in plain JavaScript, no bundler.

It needs the `sirena-gift` app (`major: 1`, fields `isGift`, `recipientName`, `recipientEmail`,
`giftMessage`, all strings) in the orderForm configuration of the account (the instructor sets it up).

## Try it

Link it in a development workspace, never in master, and open `/checkout/#/cart`
with items in the cart. In the browser console:

```js
vtexjs.checkout.orderForm.customData
```
