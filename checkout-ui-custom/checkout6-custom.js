/*
 * VTEX IO Training · Session 6 · checkout6-custom.js
 *
 * The checkout is the legacy SPA (Knockout.js + jQuery), not Store Framework:
 * no React, no blocks, no messages builder. This file is served at
 * /files/checkout6-custom.js, concatenated with the same file of every other
 * installed app that uses the checkout-ui-custom builder.
 *
 * Every example is an isolated IIFE: if one fails, the others keep working.
 * Run them one by one in the demo by commenting out the rest.
 */

/* ------------------------------------------------------------------ */
/* Shared helpers                                                     */
/* ------------------------------------------------------------------ */
window.trainingCheckout = (function () {
  // "#/cart" -> "cart", "#/shipping" -> "shipping", "#/payment" -> "payment"...
  function getStep() {
    var match = window.location.hash.match(/^#\/([a-z]+)/)
    return match ? match[1] : 'cart'
  }

  // The orderForm sends money in cents: 150000 = RD$ 1,500.00
  function getItemsTotal(orderForm) {
    var totalizers = (orderForm && orderForm.totalizers) || []
    var items = totalizers.filter(function (t) {
      return t.id === 'Items'
    })[0]
    return items ? items.value : 0
  }

  function formatMoney(cents) {
    return 'RD$ ' + (cents / 100).toLocaleString('es-DO', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  }

  return { getStep: getStep, getItemsTotal: getItemsTotal, formatMoney: formatMoney }
})()

/* ------------------------------------------------------------------ */
/* 1. Log every step change (hashchange)                              */
/* ------------------------------------------------------------------ */
;(function stepLogger() {
  var previous = window.trainingCheckout.getStep()
  console.info('[training] initial step:', previous)

  window.addEventListener('hashchange', function onHashChange() {
    var current = window.trainingCheckout.getStep()
    if (current === previous) return
    console.info('[training] step:', previous, '->', current)
    previous = current
  })
})()

/* ------------------------------------------------------------------ */
/* 2. Show or hide a block per step (body class + CSS)                */
/* ------------------------------------------------------------------ */
;(function stepBodyClass() {
  var STEPS = ['cart', 'email', 'profile', 'shipping', 'payment']

  function applyStepClass() {
    var step = window.trainingCheckout.getStep()
    STEPS.forEach(function (s) {
      document.body.classList.toggle('training-step-' + s, s === step)
    })
  }

  // The banner is shown only in the cart by checkout6-custom.css
  $(function () {
    if (!document.querySelector('.training-help-banner')) {
      $('.container-main').first().prepend(
        '<div class="training-help-banner">' +
          '¿Dudas con tu pedido? Escríbenos antes de pagar y te ayudamos.' +
          '</div>'
      )
    }
    applyStepClass()
  })
  window.addEventListener('hashchange', applyStepClass)
})()

/* ------------------------------------------------------------------ */
/* 3. Free shipping progress (orderFormUpdated.vtex)                  */
/* ------------------------------------------------------------------ */
;(function freeShippingProgress() {
  var GOAL = 300000 // RD$ 3,000.00 in cents: use your store's real rule

  function render(orderForm) {
    var total = window.trainingCheckout.getItemsTotal(orderForm)
    var $box = $('.training-free-shipping')

    if (!$box.length) {
      $box = $('<div class="training-free-shipping"></div>')
      $('.cart-template .summary-template-holder').first().prepend($box)
    }
    if (!total) return $box.hide()

    var missing = GOAL - total
    var percent = Math.min(100, Math.round((total / GOAL) * 100))
    var text =
      missing > 0
        ? 'Te faltan <b>' + window.trainingCheckout.formatMoney(missing) + '</b> para el envío gratis'
        : '¡Tu pedido tiene envío gratis!'

    $box
      .toggleClass('is-complete', missing <= 0)
      .html(
        '<p>' + text + '</p>' +
          '<div class="training-free-shipping__bar"><span style="width:' + percent + '%"></span></div>'
      )
      .show()
  }

  // Fired by vtex.js every time the orderForm changes (items, shipping, coupon...)
  $(window).on('orderFormUpdated.vtex', function (_event, orderForm) {
    render(orderForm)
  })
})()

/* ------------------------------------------------------------------ */
/* 4. Minimum order value warning                                     */
/* ------------------------------------------------------------------ */
;(function minimumOrderWarning() {
  var MINIMUM = 50000 // RD$ 500.00 in cents

  // The real rule belongs in the orderForm configuration
  // (minimumValueAccumulated): this script only explains it to the shopper.
  $(window).on('orderFormUpdated.vtex', function (_event, orderForm) {
    var total = window.trainingCheckout.getItemsTotal(orderForm)
    var below = total > 0 && total < MINIMUM
    var $warning = $('.training-minimum-warning')

    if (!$warning.length) {
      $warning = $('<p class="training-minimum-warning"></p>')
      $('.cart-template .cart-links-bottom').first().before($warning)
    }

    $warning
      .text('El pedido mínimo es ' + window.trainingCheckout.formatMoney(MINIMUM) + '.')
      .toggle(below)
    $('#cart-to-orderform').toggleClass('training-disabled', below)
  })
})()

/* ------------------------------------------------------------------ */
/* 5. "Updating cart" indicator (checkoutRequestBegin / End)          */
/* ------------------------------------------------------------------ */
;(function requestIndicator() {
  var $badge = $('<div class="training-updating">Actualizando tu carrito…</div>')

  $(function () {
    $('body').append($badge)
  })

  // vtex.js fires these around every request to the Checkout API
  $(window).on('checkoutRequestBegin.vtex', function () {
    $badge.addClass('is-visible')
  })
  $(window).on('checkoutRequestEnd.vtex', function () {
    $badge.removeClass('is-visible')
  })
})()

/* ------------------------------------------------------------------ */
/* 6. Custom field saved in customData (sirena-training.deliveryNote) */
/* ------------------------------------------------------------------ */
;(function deliveryNoteField() {
  // Created once with POST /api/checkout/pvt/configuration/orderForm (see Postman)
  var APP_ID = 'sirena-training'
  var FIELD = 'deliveryNote'
  var MAX_LENGTH = 120

  function getSavedNote(orderForm) {
    var apps = (orderForm && orderForm.customData && orderForm.customData.customApps) || []
    var app = apps.filter(function (a) {
      return a.id === APP_ID
    })[0]
    return (app && app.fields && app.fields[FIELD]) || ''
  }

  function save(value) {
    var $status = $('.training-note__status')
    $status.text('Guardando…')

    window.vtexjs.checkout
      .setCustomData({ app: APP_ID, field: FIELD, value: value })
      .done(function () {
        $status.text('Guardado')
      })
      .fail(function () {
        $status.text('No se pudo guardar. Intenta de nuevo.')
      })
  }

  // Knockout re-renders parts of the cart: insert the field again if it is gone
  function ensureField(orderForm) {
    var $holder = $('.cart-template .summary-template-holder').first()
    if (!$holder.length) return

    var $field = $('.training-note')
    if (!$field.length) {
      $field = $(
        '<div class="training-note">' +
          '<label for="training-note-input">Instrucciones para la entrega</label>' +
          '<textarea id="training-note-input" maxlength="' + MAX_LENGTH + '" ' +
          'placeholder="Ej.: dejar en recepción"></textarea>' +
          '<div class="training-note__meta"><span class="training-note__count"></span>' +
          '<span class="training-note__status"></span></div>' +
          '</div>'
      )
      $holder.append($field)
    }

    // Restore the saved value, but never overwrite what the shopper is typing
    var $input = $('#training-note-input')
    if (!$input.is(':focus')) $input.val(getSavedNote(orderForm))
    $('.training-note__count').text($input.val().length + '/' + MAX_LENGTH)
  }

  $(window).on('orderFormUpdated.vtex', function (_event, orderForm) {
    ensureField(orderForm)
  })

  // Validate and save when the shopper leaves the field (one request, not one per key)
  $(document).on('input', '#training-note-input', function () {
    $('.training-note__count').text(this.value.length + '/' + MAX_LENGTH)
  })
  $(document).on('change', '#training-note-input', function () {
    var value = $.trim(this.value)
    if (value === getSavedNote(window.vtexjs.checkout.orderForm)) return
    save(value)
  })
})()

/* ------------------------------------------------------------------ */
/* 7. Knockout: read the view model of the profile form (advanced)    */
/* ------------------------------------------------------------------ */
;(function profileEmailWatcher() {
  // Not an official API: the view models can change without notice. Always
  // check that they exist and fail silently.
  function attach() {
    var form = document.getElementById('client-profile-data')
    var viewModel = form && window.ko && window.ko.dataFor(form)

    if (!viewModel || !window.ko.isObservable(viewModel.email)) return false

    viewModel.email.subscribe(function (email) {
      console.info('[training] profile email changed:', email)
    })
    return true
  }

  var attached = false
  window.addEventListener('hashchange', function () {
    if (!attached && window.trainingCheckout.getStep() === 'profile') {
      attached = attach()
    }
  })
})()

/* ------------------------------------------------------------------ */
/* 8. Gift form saved in customData (sirena-gift)                     */
/* ------------------------------------------------------------------ */
// WORKSHOP · Bloque 4: example 8, giftForm, in its own IIFE.
// App sirena-gift, fields isGift, recipientName, recipientEmail, giftMessage
// (all strings). Plain JavaScript, no bundler.
;(function giftForm() {
  // TODO (WORKSHOP · Bloque 4)
  // - Once, when the DOM is ready: the delegated events of the form.
  // - orderFormUpdated.vtex, handler 1: draw (or insert again) the
  //   "Es para regalo" form on the cart step (#/cart).
  // - orderFormUpdated.vtex, handler 2: copy the gift mode of the store
  //   (localStorage sirena.giftMode) to the cart if it has no isGift yet,
  //   ignoring the echo of its own write.
  // - checkoutRequestBegin.vtex / checkoutRequestEnd.vtex: loading state.
  // - hashchange: draw the form again when the shopper is back on #/cart.
})()
