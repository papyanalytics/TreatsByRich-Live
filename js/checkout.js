import {
  getDoc,
  doc
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";

import {
  db
} from "../config/firebaseConfig.js";

// =========================================================
// CHECKOUT CONFIG
// =========================================================

const CHECKOUT_CONFIG = {
  cartStorageKey:
    window.APP_CONFIG?.cartStorageKey ||
    "tbrCart"
};

// =========================================================
// DOM
// =========================================================

const form =
  document.getElementById(
    "checkoutForm"
  );

const deliveryFields =
  document.getElementById(
    "deliveryFields"
  );

const deliveryNotice =
  document.getElementById(
    "deliveryNotice"
  );

const mobileMoneyFields =
  document.getElementById(
    "mobileMoneyFields"
  );

const bankTransferFields =
  document.getElementById(
    "bankTransferFields"
  );

const paymentConfirmationSection =
  document.getElementById(
    "paymentConfirmationSection"
  );

const paymentConfirmationInput =
  document.getElementById(
    "paymentConfirmation"
  );

const orderSummary =
  document.getElementById(
    "orderSummary"
  );

const subtotalAmount =
  document.getElementById(
    "subtotalAmount"
  );

const discountAmount =
  document.getElementById(
    "discountAmount"
  );

const deliveryFeeAmount =
  document.getElementById(
    "deliveryFeeAmount"
  );

const grandTotalElement =
  document.getElementById(
    "grandTotal"
  );

const placeOrderButton =
  document.getElementById(
    "placeOrderButton"
  );

const whatsappHandoffNotice =
  document.getElementById(
    "whatsappHandoffNotice"
  );

let whatsappHandoffStarted = false;

// =========================================================
// ERRORS
// =========================================================

const errorMap = {
  nameError:
    "Please enter your full name.",

  phoneError:
    "Please enter a valid phone number.",

  addressError:
    "Please complete your delivery address.",

  paymentMethodError:
    "Please select a payment method.",

  paymentConfirmationError:
    "Please confirm that you have completed this payment."
};

// =========================================================
// PAYMENT SETTINGS
// =========================================================

const DEFAULT_PAYMENT_SETTINGS = {
  momoNumber:
    "0538517831",

  momoName:
    "Treats by Rich",

  bankName:
    "GCB",

  bankAccountNumber:
    "1011440001239",

  bankAccountName:
    "Treats by Rich"
};

let paymentSettings = {
  ...DEFAULT_PAYMENT_SETTINGS
};

// =========================================================
// CART
// =========================================================

function getCart() {
  const raw =
    localStorage.getItem(
      CHECKOUT_CONFIG.cartStorageKey
    );

  try {
    return raw
      ? JSON.parse(raw)
      : [];
  } catch (error) {
    console.warn(
      "[Treats By Rich] Could not read cart:",
      error
    );

    return [];
  }
}

// =========================================================
// HELPERS
// =========================================================

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatPrice(value) {
  return `GH₵${Number(
    value || 0
  ).toFixed(2)}`;
}

function getItemTotals(item) {
  const quantity =
    Math.max(
      1,
      Number(
        item.quantity || 1
      )
    );

  const unitPrice =
    Number(
      item.unitPrice ||
        item.price ||
        0
    );

  const totalPrice =
    Number(
      item.totalPrice ||
        unitPrice * quantity
    );

  return {
    quantity,
    unitPrice,
    totalPrice
  };
}

// =========================================================
// FIRESTORE PAYMENT SETTINGS
// =========================================================

async function loadPaymentSettings() {
  try {
    if (!db) {
      console.warn(
        "[Treats By Rich] Firestore is unavailable. Using default payment details."
      );

      return;
    }

    const settingsRef =
      doc(
        db,
        "settings",
        "business"
      );

    const snapshot =
      await getDoc(
        settingsRef
      );

    if (!snapshot.exists()) {
      console.warn(
        "[Treats By Rich] No saved business settings found. Using defaults."
      );

      return;
    }

    const data =
      snapshot.data() || {};

    paymentSettings = {
      momoNumber:
        data.momoNumber ||
        DEFAULT_PAYMENT_SETTINGS.momoNumber,

      momoName:
        data.momoName ||
        DEFAULT_PAYMENT_SETTINGS.momoName,

      bankName:
        data.bankName ||
        DEFAULT_PAYMENT_SETTINGS.bankName,

      bankAccountNumber:
        data.bankAccountNumber ||
        DEFAULT_PAYMENT_SETTINGS.bankAccountNumber,

      bankAccountName:
        data.bankAccountName ||
        DEFAULT_PAYMENT_SETTINGS.bankAccountName
    };

    console.log(
      "[Treats By Rich] Payment settings loaded from Firestore:",
      paymentSettings
    );

  } catch (error) {
    console.warn(
      "[Treats By Rich] Could not load payment settings. Using defaults.",
      error
    );
  }
}

// =========================================================
// APPLY FIREBASE PAYMENT SETTINGS
// =========================================================

function applyPaymentSettings() {
  const momoNumberValue =
    document.getElementById(
      "momoNumberValue"
    );

  const momoAccountNameValue =
    document.getElementById(
      "momoAccountNameValue"
    );

  const bankNameValue =
    document.getElementById(
      "bankNameValue"
    );

  const bankAccountNumberValue =
    document.getElementById(
      "bankAccountNumberValue"
    );

  const bankAccountNameValue =
    document.getElementById(
      "bankAccountNameValue"
    );

  const momoCopyButton =
    document.querySelector(
      '#mobileMoneyFields .payment-copy-btn'
    );

  const bankCopyButton =
    document.querySelector(
      '#bankTransferFields .payment-copy-btn'
    );

  if (momoNumberValue) {
    momoNumberValue.textContent =
      paymentSettings.momoNumber;
  }

  if (momoAccountNameValue) {
    momoAccountNameValue.textContent =
      paymentSettings.momoName;
  }

  if (bankNameValue) {
    bankNameValue.textContent =
      paymentSettings.bankName;
  }

  if (bankAccountNumberValue) {
    bankAccountNumberValue.textContent =
      paymentSettings.bankAccountNumber;
  }

  if (bankAccountNameValue) {
    bankAccountNameValue.textContent =
      paymentSettings.bankAccountName;
  }

  if (momoCopyButton) {
    momoCopyButton.dataset.copyValue =
      paymentSettings.momoNumber;
  }

  if (bankCopyButton) {
    bankCopyButton.dataset.copyValue =
      paymentSettings.bankAccountNumber;
  }
}

// =========================================================
// RECEIVING METHOD
// =========================================================

function getReceivingMethod() {
  return (
    form?.querySelector(
      'input[name="deliveryMethod"]:checked'
    )?.value ||
    "Pickup"
  );
}

function updateDeliveryFields() {
  const receivingMethod =
    getReceivingMethod();

  const isDelivery =
    receivingMethod ===
    "Delivery";

  if (deliveryFields) {
    deliveryFields.style.display =
      isDelivery
        ? "block"
        : "none";

    deliveryFields.setAttribute(
      "aria-hidden",
      isDelivery
        ? "false"
        : "true"
    );
  }

  /*
   * Delivery has NO fee.
   * The customer simply selects Delivery,
   * provides their address and arranges their own rider.
   */
  if (deliveryNotice) {
    deliveryNotice.style.display =
      "flex";
  }

  const streetAddress =
    document.getElementById(
      "streetAddress"
    );

  if (streetAddress) {
    if (isDelivery) {
      streetAddress.setAttribute(
        "required",
        "required"
      );
    } else {
      streetAddress.removeAttribute(
        "required"
      );
    }
  }
}

// =========================================================
// CART TOTALS
// =========================================================

function getSubtotal(
  cartItems
) {
  return cartItems.reduce(
    (sum, item) =>
      sum +
      getItemTotals(item)
        .totalPrice,
    0
  );
}

// =========================================================
// ORDER ITEMS
// =========================================================

function buildOrderItems(
  cartItems
) {
  return cartItems.map(
    (item, index) => {
      const {
        quantity,
        unitPrice,
        totalPrice
      } = getItemTotals(item);

      return {
        productId:
          item.productId ||
          item.id ||
          `cart-item-${index + 1}`,

        productName:
          item.name ||
          "Treat Item",

        size:
          item.size ||
          "Standard",

        quantity,

        extras:
          Array.isArray(
            item.extras
          )
            ? item.extras.filter(
                Boolean
              )
            : [],

        price:
          unitPrice,

        unitPrice,

        totalPrice
      };
    }
  );
}

// =========================================================
// ORDER SUMMARY
// =========================================================

function renderSummary() {
  const cart =
    getCart();

  if (!orderSummary) {
    return;
  }

  orderSummary.innerHTML =
    "";

  if (!cart.length) {
    orderSummary.innerHTML = `
      <p style="color: var(--text-muted);">
        Your cart is empty. Add items before checking out.
      </p>
    `;

    if (subtotalAmount) {
      subtotalAmount.textContent =
        formatPrice(0);
    }

    if (discountAmount) {
      discountAmount.textContent =
        `−${formatPrice(0)}`;
    }

    if (deliveryFeeAmount) {
      deliveryFeeAmount.textContent =
        formatPrice(0);
    }

    if (grandTotalElement) {
      grandTotalElement.textContent =
        formatPrice(0);
    }

    if (placeOrderButton) {
      placeOrderButton.disabled =
        true;
    }

    return;
  }

  let subtotal = 0;

  cart.forEach(
    (item) => {
      const itemTotals =
        getItemTotals(item);

      subtotal +=
        itemTotals.totalPrice;

      const extras =
        Array.isArray(
          item.extras
        )
          ? item.extras.filter(
              Boolean
            )
          : [];

      const safeName =
        escapeHtml(
          item.name ||
            "Treat Item"
        );

      const safeSize =
        escapeHtml(
          item.size ||
            "Standard"
        );

      const safeExtras =
        extras
          .map(
            (extra) =>
              escapeHtml(
                extra
              )
          )
          .join(", ");

      const summary =
        document.createElement(
          "article"
        );

      summary.className =
        "summary-item";

      summary.innerHTML = `
        <img
          src="${
            item.image ||
            "images/product-placeholder.png"
          }"
          alt="${safeName}"
        />

        <div>
          <strong>
            ${safeName}
          </strong>

          <div class="summary-meta">

            <span>
              ${safeSize}
            </span>

            ${
              safeExtras
                ? `
                  <span>
                    + ${safeExtras}
                  </span>
                `
                : ""
            }

            <span>
              Qty ${itemTotals.quantity}
            </span>

            <span>
              ${formatPrice(
                itemTotals.totalPrice
              )}
            </span>

          </div>
        </div>
      `;

      orderSummary.appendChild(
        summary
      );
    }
  );

  /*
   * IMPORTANT:
   * There is deliberately NO delivery fee.
   */
  const discount =
    window.TBRPromotion.calculateChristmasDiscount(
      subtotal
    );

  const deliveryFee = 0;

  if (subtotalAmount) {
    subtotalAmount.textContent =
      formatPrice(
        subtotal
      );
  }

  if (discountAmount) {
    discountAmount.textContent =
      `−${formatPrice(discount)}`;
  }

  if (deliveryFeeAmount) {
    deliveryFeeAmount.textContent =
      formatPrice(deliveryFee);
  }

  if (grandTotalElement) {
    grandTotalElement.textContent =
      formatPrice(
        subtotal - discount + deliveryFee
      );
  }

  if (placeOrderButton) {
    placeOrderButton.disabled =
      false;
  }
}

// =========================================================
// FORM ERRORS
// =========================================================

function clearErrors() {
  Object.keys(
    errorMap
  ).forEach(
    (id) => {
      const node =
        document.getElementById(
          id
        );

      if (node) {
        node.textContent =
          "";
      }
    }
  );
}

function showError(
  fieldId
) {
  const element =
    document.getElementById(
      fieldId
    );

  if (element) {
    element.textContent =
      errorMap[fieldId];
  }
}

// =========================================================
// VALIDATION
// =========================================================

function validateForm() {
  if (!form) {
    return false;
  }

  clearErrors();

  const fullName =
    form.fullName.value.trim();

  const phoneNumber =
    form.phoneNumber.value.trim();

  const receivingMethod =
    getReceivingMethod();

  const paymentMethod =
    form.paymentMethod.value;

  let isValid =
    true;

  if (!fullName) {
    showError(
      "nameError"
    );

    isValid =
      false;
  }

  if (
    !/^\+?[0-9\s-]{8,}$/.test(
      phoneNumber
    )
  ) {
    showError(
      "phoneError"
    );

    isValid =
      false;
  }

  /*
   * Delivery address is required only when
   * the customer chooses Delivery.
   */
  if (
    receivingMethod ===
    "Delivery"
  ) {
    const streetAddress =
      form.streetAddress?.value.trim();

    if (!streetAddress) {
      showError(
        "addressError"
      );

      isValid =
        false;
    }
  }

  if (!paymentMethod) {
    showError(
      "paymentMethodError"
    );

    isValid =
      false;
  }

  if (
    !paymentConfirmationInput?.checked
  ) {
    showError(
      "paymentConfirmationError"
    );

    isValid =
      false;
  }

  return isValid;
}

// =========================================================
// ORDER PAYLOAD
// =========================================================

function buildOrderPayload(
  cartItems
) {
  const paymentMethod =
    form.paymentMethod.value;

  const receivingMethod =
    getReceivingMethod();

  const isDelivery =
    receivingMethod ===
    "Delivery";

  const subtotal =
    getSubtotal(
      cartItems
    );

  /*
   * Delivery is NEVER charged.
   */
  const deliveryFee = 0;

  const discount =
    window.TBRPromotion.calculateChristmasDiscount(
      subtotal
    );

  const grandTotal =
    subtotal -
    discount +
    deliveryFee;

  const items =
    buildOrderItems(
      cartItems
    );

  return {
    fullName:
      form.fullName.value.trim(),

    phone:
      form.phoneNumber.value.trim(),

    emailAddress:
      form.emailAddress.value.trim(),

    deliveryMethod:
      receivingMethod,

    streetAddress:
      isDelivery
        ? form.streetAddress.value.trim()
        : "",

    city:
      isDelivery
        ? form.city.value.trim()
        : "",

    region:
      isDelivery
        ? form.region.value.trim()
        : "",

    landmark:
      isDelivery
        ? form.landmark.value.trim()
        : "",

    deliveryInstructions:
      isDelivery
        ? form.deliveryInstructions.value.trim()
        : "",

    /*
     * Payment
     */
    paymentMethod,

    orderNotes:
      form.orderNotes.value.trim(),

    items,

    subtotal,

    deliveryFee,

    discount,

    grandTotal,
  };
}

function getWhatsAppNumber() {
  const phoneNumber =
    String(
      window.APP_CONFIG?.whatsappNumber || ""
    ).replace(/\D/g, "");

  if (!/^233\d{9}$/.test(phoneNumber)) {
    throw new Error(
      "WhatsApp checkout is unavailable because the business WhatsApp number is not configured."
    );
  }

  return phoneNumber;
}

function buildWhatsAppMessage(orderPayload) {
  const isDelivery =
    orderPayload.deliveryMethod === "Delivery";

  const deliveryAddress = [
    orderPayload.streetAddress,
    orderPayload.city,
    orderPayload.region,
    orderPayload.landmark
      ? `Landmark: ${orderPayload.landmark}`
      : ""
  ]
    .filter(Boolean)
    .join(", ");

  const itemLines =
    orderPayload.items.map(
      (item, index) => {
        const extras =
          item.extras.length
            ? ` (+ ${item.extras.join(", ")})`
            : "";

        return `${index + 1}. ${item.productName} - ${item.size}${extras} x ${item.quantity} @ ${formatPrice(item.unitPrice)} each = ${formatPrice(item.totalPrice)}`;
      }
    );

  const specialInstructions = [
    orderPayload.deliveryInstructions
      ? `Delivery instructions: ${orderPayload.deliveryInstructions}`
      : "",
    orderPayload.orderNotes
      ? `Special instructions: ${orderPayload.orderNotes}`
      : ""
  ]
    .filter(Boolean)
    .join("\n");

  const lines = [
    "Hello Treats By Rich! I'd like to place an order.",
    "",
    "CUSTOMER DETAILS",
    `Name: ${orderPayload.fullName}`,
    `Phone: ${orderPayload.phone}`,
    ...(orderPayload.emailAddress
      ? [`Email: ${orderPayload.emailAddress}`]
      : []),
    `Delivery method: ${orderPayload.deliveryMethod}`,
    `Address: ${isDelivery ? deliveryAddress || "Not provided" : "Pickup"}`,
    "",
    "ORDER DETAILS",
    ...itemLines,
    `Subtotal: ${formatPrice(orderPayload.subtotal)}`,
    `Discount: ${formatPrice(orderPayload.discount)}`,
    `Delivery fee: ${formatPrice(orderPayload.deliveryFee)}`,
    `TOTAL: ${formatPrice(orderPayload.grandTotal)}`,
    `Payment method: ${orderPayload.paymentMethod}`,
    "",
    specialInstructions || "Special instructions: None",
    "",
    "Please confirm my order. Thank you!"
  ];

  return lines.join("\n");
}

// =========================================================
// SUBMIT ORDER
// =========================================================

function handleOrderSubmit(
  event
) {
  event.preventDefault();

  if (whatsappHandoffStarted) {
    return;
  }

  if (!validateForm()) {
    return;
  }

  const cartItems =
    getCart();

  if (!cartItems.length) {
    alert(
      "Your cart is empty."
    );

    return;
  }

  const orderPayload =
    buildOrderPayload(
      cartItems
    );

  let whatsappUrl;
  try {
    whatsappUrl =
      `https://wa.me/${getWhatsAppNumber()}?text=${encodeURIComponent(
        buildWhatsAppMessage(orderPayload)
      )}`;
  } catch (error) {
    if (whatsappHandoffNotice) {
      whatsappHandoffNotice.textContent =
        error.message;
    }
    return;
  }

  whatsappHandoffStarted = true;
  placeOrderButton.disabled = true;
  placeOrderButton.textContent = "Opening WhatsApp...";

  if (whatsappHandoffNotice) {
    whatsappHandoffNotice.textContent =
      "Opening WhatsApp with your order details. Press Send in WhatsApp to submit your order. This website has not saved an order or created a tracking record.";
  }

  let whatsappWindow;
  try {
    whatsappWindow =
      window.open("about:blank", "_blank");

    if (whatsappWindow) {
      whatsappWindow.opener = null;
      whatsappWindow.location.href =
        whatsappUrl;
    } else {
      window.location.assign(whatsappUrl);
    }

    placeOrderButton.textContent = "WhatsApp Opened";

    if (whatsappHandoffNotice) {
      whatsappHandoffNotice.textContent =
        "WhatsApp has opened with your order details. Press Send in WhatsApp to submit your order. This website has not saved an order or created a tracking record.";
    }
  } catch (error) {
    whatsappWindow?.close();
    whatsappHandoffStarted = false;
    placeOrderButton.disabled = false;
    placeOrderButton.textContent = "Place Order";

    if (whatsappHandoffNotice) {
      whatsappHandoffNotice.textContent =
        "Could not open WhatsApp. Please check your browser settings and try again. Your order has not been submitted.";
    }

    console.error(
      "[Treats By Rich] WhatsApp handoff failed:",
      error
    );
  }
}

// =========================================================
// PAYMENT DETAILS
// =========================================================

function showPaymentDetails(
  paymentMethod
) {
  const isMobileMoney =
    paymentMethod ===
    "Mobile Money";

  const isBankTransfer =
    paymentMethod ===
    "Bank Transfer";

  if (mobileMoneyFields) {
    mobileMoneyFields.style.display =
      isMobileMoney
        ? "block"
        : "none";

    mobileMoneyFields.setAttribute(
      "aria-hidden",
      isMobileMoney
        ? "false"
        : "true"
    );
  }

  if (bankTransferFields) {
    bankTransferFields.style.display =
      isBankTransfer
        ? "block"
        : "none";

    bankTransferFields.setAttribute(
      "aria-hidden",
      isBankTransfer
        ? "false"
        : "true"
    );
  }

  if (
    paymentConfirmationSection
  ) {
    const showConfirmation =
      isMobileMoney ||
      isBankTransfer;

    paymentConfirmationSection.style.display =
      showConfirmation
        ? "block"
        : "none";

    paymentConfirmationSection.setAttribute(
      "aria-hidden",
      showConfirmation
        ? "false"
        : "true"
    );
  }
}

// =========================================================
// COPY PAYMENT DETAILS
// =========================================================

async function handleCopyClick(
  button
) {
  const value =
    button.dataset.copyValue ||
    "";

  if (!value) {
    return;
  }

  try {
    if (
      navigator.clipboard?.writeText
    ) {
      await navigator.clipboard.writeText(
        value
      );

    } else {
      const tempInput =
        document.createElement(
          "textarea"
        );

      tempInput.value =
        value;

      tempInput.style.position =
        "fixed";

      tempInput.style.opacity =
        "0";

      document.body.appendChild(
        tempInput
      );

      tempInput.focus();

      tempInput.select();

      document.execCommand(
        "copy"
      );

      document.body.removeChild(
        tempInput
      );
    }

    const originalLabel =
      button.textContent;

    button.textContent =
      "Copied!";

    button.classList.add(
      "is-copied"
    );

    window.setTimeout(
      () => {
        button.textContent =
          originalLabel;

        button.classList.remove(
          "is-copied"
        );
      },
      1500
    );

  } catch (error) {
    console.warn(
      "[Treats By Rich] Copy failed:",
      error
    );

    button.textContent =
      "Copy failed";

    window.setTimeout(
      () => {
        button.textContent =
          "Copy";
      },
      1500
    );
  }
}

// =========================================================
// RADIO BEHAVIOR
// =========================================================

function updateRadioCardStates(
  selector
) {
  form
    ?.querySelectorAll(
      selector
    )
    .forEach(
      (radio) => {
        radio
          .closest(
            ".radio-card"
          )
          ?.classList.toggle(
            "checked",
            radio.checked
          );
      }
    );
}

function attachOptionBehavior() {
  if (!form) {
    return;
  }

  // =======================================================
  // RECEIVING METHOD
  // =======================================================

  form
    .querySelectorAll(
      'input[name="deliveryMethod"]'
    )
    .forEach(
      (radio) => {
        radio.addEventListener(
          "change",
          () => {
            updateRadioCardStates(
              'input[name="deliveryMethod"]'
            );

            updateDeliveryFields();

            const addressError =
              document.getElementById(
                "addressError"
              );

            if (
              addressError
            ) {
              addressError.textContent =
                "";
            }
          }
        );
      }
    );

  // =======================================================
  // PAYMENT METHODS
  // =======================================================

  form
    .querySelectorAll(
      'input[name="paymentMethod"]'
    )
    .forEach(
      (radio) => {
        radio.addEventListener(
          "change",
          () => {
            updateRadioCardStates(
              'input[name="paymentMethod"]'
            );

            showPaymentDetails(
              radio.value
            );

            const methodErrorNode =
              document.getElementById(
                "paymentMethodError"
              );

            if (
              methodErrorNode
            ) {
              methodErrorNode.textContent =
                "";
            }

            const confirmErrorNode =
              document.getElementById(
                "paymentConfirmationError"
              );

            if (
              confirmErrorNode
            ) {
              confirmErrorNode.textContent =
                "";
            }
          }
        );
      }
    );

  // =======================================================
  // PAYMENT CONFIRMATION
  // =======================================================

  paymentConfirmationInput?.addEventListener(
    "change",
    () => {
      const errorNode =
        document.getElementById(
          "paymentConfirmationError"
        );

      if (
        errorNode &&
        paymentConfirmationInput.checked
      ) {
        errorNode.textContent =
          "";
      }
    }
  );

  // =======================================================
  // COPY BUTTONS
  // =======================================================

  form
    .querySelectorAll(
      ".payment-copy-btn"
    )
    .forEach(
      (button) => {
        button.addEventListener(
          "click",
          () =>
            handleCopyClick(
              button
            )
        );
      }
    );

  // =======================================================
  // SUBMIT
  // =======================================================

  form.addEventListener(
    "submit",
    handleOrderSubmit
  );
}

// =========================================================
// INIT
// =========================================================

async function init() {
  if (!form) {
    return;
  }

  // Load Firebase settings first.
  await loadPaymentSettings();

  // Apply saved payment information.
  applyPaymentSettings();

  // Set initial receiving method.
  updateRadioCardStates(
    'input[name="deliveryMethod"]'
  );

  updateDeliveryFields();

  // Set initial payment method.
  const selectedPayment =
    form.querySelector(
      'input[name="paymentMethod"]:checked'
    )?.value;

  showPaymentDetails(
    selectedPayment
  );

  attachOptionBehavior();

  renderSummary();

  window.addEventListener(
    "tbr:cart-updated",
    renderSummary
  );

  window.addEventListener(
    "storage",
    (event) => {
      if (
        event.key ===
        CHECKOUT_CONFIG.cartStorageKey
      ) {
        renderSummary();
      }
    }
  );

  console.log(
    "[Treats By Rich] Checkout initialized."
  );
}

init();