# training-checkout (session 6)

Checkout customization as code: an IO app with the `checkout-ui-custom` builder.

```
checkout-ui-custom/
├── checkout6-custom.js    Served at /files/checkout6-custom.js
└── checkout6-custom.css   Served at /files/checkout6-custom.css
```

Examples in `checkout6-custom.js`, each one an isolated IIFE:

1. Log the step changes (`hashchange`).
2. Show a banner only in the cart (body class per step + CSS).
3. Free shipping progress (`orderFormUpdated.vtex`).
4. Minimum order value warning.
5. "Updating cart" indicator (`checkoutRequestBegin.vtex` / `checkoutRequestEnd.vtex`).
6. Custom field `deliveryNote` saved in `customData` with `vtexjs.checkout.setCustomData`.
7. Knockout: subscribe to an observable of the profile form (not an official API).

Example 6 needs the `sirena-training` app in the orderForm configuration first:
see `postman/` in the project root.

Link it in a development workspace, never in master, and open `/checkout/#/cart`
with items in the cart.

## Workshop S7: gift form (example 8)

Starting point for the session 7 workshop (block 4): look for `WORKSHOP · Bloque 4`
at the end of `checkout6-custom.js` and `checkout6-custom.css`. Example 8 needs the
`sirena-gift` app in the orderForm configuration of the account (the instructor sets it up).
