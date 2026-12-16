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
  var APP_ID = 'sirena-gift'
  var MAX_NAME = 60
  var MAX_EMAIL = 120
  var MAX_MESSAGE = 200
  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  var STORE_GIFT_KEY = 'sirena.giftMode' // written by GiftProvider in the store (same domain)

  // The first orderForm the checkout loads comes with customData: null even
  // when the cart has data. Nothing is copied from the store until the full
  // orderForm (requested once on DOM ready) has arrived.
  var fullOrderFormLoaded = false

  // true while the shopper has unsaved changes in the form: re-renders of the
  // cart must not overwrite them with the saved values
  var dirty = false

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

  // Right after loading, /checkout/ may still have no hash: that is the cart too
  function isCartStep() {
    var hash = window.location.hash
    return hash === '' || hash === '#/' || hash.indexOf('#/cart') === 0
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
      dirty = false // a new form has nothing typed yet
    }

    // Restore the saved values (.val() never parses HTML), but never
    // overwrite what the shopper is typing or has not saved yet
    if (!dirty && !$box.find(':focus').length) {
      var fields = getGiftFields(orderForm)
      $('#sirena-gift-check').prop('checked', fields.isGift === 'true')
      $('#sirena-gift-name').val(fields.recipientName || '')
      $('#sirena-gift-email').val(fields.recipientEmail || '')
      $('#sirena-gift-message').val(fields.giftMessage || '')
    }
    $box.toggleClass('is-open', $('#sirena-gift-check').is(':checked'))
  }

  // The store activated the gift mode before the cart existed: copy it once
  function copyStoreGiftMode(orderForm) {
    if (!fullOrderFormLoaded) return // customData may still be missing
    var isGift = getGiftFields(orderForm).isGift
    if (isGift === 'true' || isGift === 'false') return // already decided (store or cart)
    if (!isStoreGiftMode()) return
    echo.arm() // before writing
    window.vtexjs.checkout
      .setCustomData({ app: APP_ID, field: 'isGift', value: 'true' })
      .fail(function onCopyFailed() {
        echo.consume() // no echo will come back
      })
  }

  function saveGift() {
    var $box = $('.sirena-gift')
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
    // $.ajax does not fire checkoutRequestBegin/End.vtex: set the busy state here
    $box.addClass('is-busy')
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
        dirty = false
        $status.text('Listo: la dedicatoria aparecerá en tu correo de confirmación.')
        window.vtexjs.checkout.getOrderForm() // refresh the UI and fire orderFormUpdated.vtex
      })
      .fail(function onSaveFailed(xhr) {
        // CHK0090 / CHK0091: sirena-gift or a field is missing in the orderForm configuration
        console.error('[sirena-gift] save failed', xhr.status)
        $status.text('No se pudo guardar. Intenta de nuevo.')
      })
      .always(function onSaveEnd() {
        $box.removeClass('is-busy')
      })
  }

  // 1. Once, when the DOM is ready: delegated events (the form is created and destroyed)
  $(function onDomReady() {
    if (!window.vtexjs || !window.vtexjs.checkout) return // not the checkout: do nothing

    // Typing marks the form as unsaved
    $(document).on('input', '#sirena-gift-name, #sirena-gift-email, #sirena-gift-message', function onGiftInput() {
      dirty = true
    })
    $(document).on('change', '#sirena-gift-check', function onGiftCheckChange() {
      $('.sirena-gift').toggleClass('is-open', this.checked)
      if (this.checked) {
        dirty = true // checked but not saved yet: keep it open
        return
      }
      // Unchecked: one field, with the vtex.js helper seen in S6
      dirty = false
      $('.sirena-gift__status').text('')
      window.vtexjs.checkout.setCustomData({ app: APP_ID, field: 'isGift', value: 'false' })
    })
    // Saved: all the fields in one request
    $(document).on('click', '#sirena-gift-save', saveGift)

    // Ask for the full orderForm once (with customData), then copy the store gift mode
    window.vtexjs.checkout.getOrderForm().done(function onFullOrderForm(orderForm) {
      fullOrderFormLoaded = true
      copyStoreGiftMode(orderForm || window.vtexjs.checkout.orderForm)
    })
  })

  // 2a. Every orderForm change · handler 1: draw the form on the cart step
  $(window).on('orderFormUpdated.vtex', function renderGiftForm(_evt, orderForm) {
    if (isCartStep()) render(orderForm)
  })

  // 2b. Every orderForm change · handler 2: copy the store gift mode, ignoring our own echo
  $(window).on('orderFormUpdated.vtex', function onOrderFormForStore(_evt, orderForm) {
    if (echo.consume()) return // our own update coming back
    copyStoreGiftMode(orderForm)
  })

  // 3. Loading state while vtex.js talks to the Checkout API
  $(window).on('checkoutRequestBegin.vtex', function onRequestBegin() {
    $('.sirena-gift').addClass('is-busy')
  })
  $(window).on('checkoutRequestEnd.vtex', function onRequestEnd() {
    $('.sirena-gift').removeClass('is-busy')
  })

  // 4. Back to the cart step without an orderForm change
  $(window).on('hashchange', function onHashChange() {
    if (isCartStep() && window.vtexjs && window.vtexjs.checkout.orderForm) {
      render(window.vtexjs.checkout.orderForm)
    }
  })
})()
