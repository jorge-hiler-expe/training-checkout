# training-checkout (session 7 workshop)

Checkout customization as code: an IO app with the `checkout-ui-custom` builder.
It holds only the code of the session 7 workshop: the "Es para regalo" form in the cart.

```
checkout-ui-custom/
├── checkout6-custom.js    Served at /files/checkout6-custom.js
└── checkout6-custom.css   Served at /files/checkout6-custom.css
email-templates/
└── order-confirmation-gift-block.html   Message Center block (reference only)
```

## Gift form

`giftForm` in `checkout6-custom.js`, in its own IIFE (plain JavaScript, no bundler):

- Draws the "Es para regalo" form on the cart step (`#/cart`) on every `orderFormUpdated.vtex`,
  and again when Knockout re-renders the cart or the shopper comes back to `#/cart`.
- Restores the saved values, but never overwrites what the shopper is typing or has not saved.
- Saves `isGift`, `recipientName`, `recipientEmail` and `giftMessage` in one request
  (`PUT /api/checkout/pub/orderForm/{orderFormId}/customData/sirena-gift`), after validating
  the name and the email. Unchecking saves `isGift: "false"` with `vtexjs.checkout.setCustomData`.
- If the store activated the gift mode (`localStorage` `sirena.giftMode`) and the cart has no
  `isGift` yet, copies it once, after the full orderForm (with `customData`) has loaded, and
  ignores the echo of its own write.
- Busy state with `checkoutRequestBegin.vtex` / `checkoutRequestEnd.vtex`.

It needs the `sirena-gift` app (`major: 1`, fields `isGift`, `recipientName`, `recipientEmail`,
`giftMessage`) in the orderForm configuration of the account (the instructor sets it up).

## Try it

Link it in a development workspace, never in master, and open `/checkout/#/cart`
with items in the cart. In the browser console:

```js
vtexjs.checkout.orderForm.customData
```

## Confirmation email

`email-templates/order-confirmation-gift-block.html` is the Handlebars block for the
"Order confirmation" template (`vtexcommerce-new-order`) of Message Center. Reference only:
it is pasted by hand in the account template, nothing uploads it.
