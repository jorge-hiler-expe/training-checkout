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
  var APP_ID = 'sirena-gift'
  var MAX_NAME = 60
  var MAX_EMAIL = 120
  var MAX_MESSAGE = 200
  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  var STORE_GIFT_KEY = 'sirena.giftMode' // written by GiftProvider in the store (same domain)

  // Safe read: the cart may not have customData yet
  function getGiftFields(orderForm) {
    try {
      var app = orderForm.customData.customApps.find(function isGiftApp(a) {
        return a.id === APP_ID
      })
      return (app && app.fields) || {}
    } catch (e) {
      return {}
    }
  }

  // localStorage can throw (blocked storage): treat it as "no gift mode"
  function isStoreGiftMode() {
    try {
      return window.localStorage.getItem(STORE_GIFT_KEY) === 'true'
    } catch (e) {
      return false
    }
  }

  // Writing to the orderForm fires orderFormUpdated.vtex again: ignore our own echo once
  function createEchoGuard() {
    var ignoreNext = false
    return {
      arm: function arm() {
        ignoreNext = true
      },
      consume: function consume() {
        var was = ignoreNext
        ignoreNext = false
        return was
      },
    }
  }

  var echo = createEchoGuard()

  function isCartStep() {
    return window.location.hash.indexOf('#/cart') === 0
  }

  // Knockout re-renders the cart: insert the form again if it is gone
  function render(orderForm) {
    var $holder = $('.cart-template .summary-template-holder').first()
    if (!$holder.length) return

    var $box = $('.sirena-gift')
    if (!$box.length) {
      $box = $(
        '<div class="sirena-gift">' +
          '<label class="sirena-gift__check"><input type="checkbox" id="sirena-gift-check"> Es para regalo</label>' +
          '<div class="sirena-gift__fields">' +
          '<input id="sirena-gift-name" maxlength="' + MAX_NAME + '" placeholder="Nombre de quien lo recibe">' +
          '<input id="sirena-gift-email" type="email" maxlength="' + MAX_EMAIL + '" placeholder="Correo de quien lo recibe">' +
          '<textarea id="sirena-gift-message" maxlength="' + MAX_MESSAGE + '" placeholder="Tu dedicatoria (opcional)"></textarea>' +
          '<button type="button" id="sirena-gift-save">Guardar regalo</button>' +
          '<p class="sirena-gift__status"></p>' +
          '</div>' +
          '</div>'
      )
      $holder.append($box)
    }

    // Restore the saved values (.val() never parses HTML), but never
    // overwrite what the shopper is typing
    if (!$box.find(':focus').length) {
      var fields = getGiftFields(orderForm)
      $('#sirena-gift-check').prop('checked', fields.isGift === 'true')
      $('#sirena-gift-name').val(fields.recipientName || '')
      $('#sirena-gift-email').val(fields.recipientEmail || '')
      $('#sirena-gift-message').val(fields.giftMessage || '')
    }
    $box.toggleClass('is-open', $('#sirena-gift-check').is(':checked'))
  }

  function saveGift() {
    var $status = $('.sirena-gift__status')
    var values = {
      isGift: 'true',
      recipientName: $.trim($('#sirena-gift-name').val()).slice(0, MAX_NAME),
      recipientEmail: $.trim($('#sirena-gift-email').val()).slice(0, MAX_EMAIL),
      giftMessage: $.trim($('#sirena-gift-message').val()).slice(0, MAX_MESSAGE),
    }

    // Validate before sending: nothing goes out with invalid data
    if (!values.recipientName || !EMAIL_PATTERN.test(values.recipientEmail)) {
      $status.text('Revisa el nombre y el correo de quien recibe el regalo.')
      return
    }

    $status.text('Guardando…')
    // Set multiple custom field values: the four fields in one request
    $.ajax({
      url:
        '/api/checkout/pub/orderForm/' +
        window.vtexjs.checkout.orderFormId +
        '/customData/' +
        APP_ID,
      type: 'PUT',
      contentType: 'application/json',
      data: JSON.stringify(values),
    })
      .done(function onSaved() {
        $status.text('Listo: la dedicatoria aparecerá en tu correo de confirmación.')
        window.vtexjs.checkout.getOrderForm() // refresh the UI and fire orderFormUpdated.vtex
      })
      .fail(function onSaveFailed(xhr) {
        // CHK0090 / CHK0091: sirena-gift or a field is missing in the orderForm configuration
        console.error('[sirena-gift] save failed', xhr.status)
        $status.text('No se pudo guardar. Intenta de nuevo.')
      })
  }

  // 1. Once, when the DOM is ready: delegated events (the form is created and destroyed)
  $(function onDomReady() {
    // Unchecked: one field, with the vtex.js helper seen in S6
    $(document).on('change', '#sirena-gift-check', function onGiftCheckChange() {
      $('.sirena-gift').toggleClass('is-open', this.checked)
      if (!this.checked) {
        window.vtexjs.checkout.setCustomData({ app: APP_ID, field: 'isGift', value: 'false' })
      }
    })
    // Saved: all the fields in one request
    $(document).on('click', '#sirena-gift-save', saveGift)
    // The first orderForm the checkout loads comes with customData: null.
    // Ask for it once: vtex.js fires orderFormUpdated.vtex with customData filled
    window.vtexjs.checkout.getOrderForm()
  })

  // 2a. Every orderForm change · handler 1: draw the form on the cart step
  $(window).on('orderFormUpdated.vtex', function renderGiftForm(_evt, orderForm) {
    if (isCartStep()) render(orderForm)
  })

  // 2b. Every orderForm change · handler 2: the store activated the gift mode before the cart existed
  $(window).on('orderFormUpdated.vtex', function copyStoreGiftMode(_evt, orderForm) {
    if (echo.consume()) return // our own update coming back
    var isGift = getGiftFields(orderForm).isGift
    if (isGift === 'true' || isGift === 'false') return // already decided (store or cart)
    if (!isStoreGiftMode()) return
    echo.arm() // before writing
    window.vtexjs.checkout.setCustomData({ app: APP_ID, field: 'isGift', value: 'true' })
  })

  // 3. Loading state while the checkout talks to the API
  $(window).on('checkoutRequestBegin.vtex', function onRequestBegin() {
    $('.sirena-gift').addClass('is-busy')
  })
  $(window).on('checkoutRequestEnd.vtex', function onRequestEnd() {
    $('.sirena-gift').removeClass('is-busy')
  })

  // 4. Back to the cart step without an orderForm change
  $(window).on('hashchange', function onHashChange() {
    if (isCartStep() && window.vtexjs.checkout.orderForm) render(window.vtexjs.checkout.orderForm)
  })
})()
