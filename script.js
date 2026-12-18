
(() => {
  "use strict";

  const defaults = {
    name: "Emma",
    message: "May your Christmas be filled with love, joy, and beautiful memories.",
    from: "Arsal",
    theme: "christmas",
    design: "Evergreen Classic"
  };
  const ORDER_ENDPOINT = "https://script.google.com/macros/s/AKfycbxokZ2X0ILyX9HioOcOoJJpaxo-zNKUN_Rsrup0NuKZ1DJjVzl42Q4fEeNnJ1gLVY4RDA/exec";
  const DELIVERY_CARD_ORIGIN = "https://arsalbbutt467-design.github.io";
  const DELIVERY_CARD_PATH = "/christmas-card-business/";
  const params = new URLSearchParams(window.location.search);
  const allowedThemes = ["christmas", "newyear"];
  const allowedDesigns = [
    "Evergreen Classic",
    "Golden New Year",
    "Royal Christmas",
    "Minimal Christmas",
    "Cute Christmas",
    "Romantic Christmas",
    "Winter Watercolor",
    "New Year Luxury"
  ];
  const requestedDesign = params.get("design");
  const requestedTheme = params.get("theme");
  const initialDesign = params.has("design")
    ? (allowedDesigns.includes(requestedDesign) ? requestedDesign : defaults.design)
    : requestedTheme && requestedTheme.toLowerCase() === "newyear"
      ? "Golden New Year"
      : defaults.design;
  const snowContainer = document.getElementById("snow");
  const card = document.getElementById("greeting-card");
  const editorPanel = document.getElementById("editor-panel");
  const orderPanel = document.getElementById("order-panel");
  const form = document.getElementById("card-form");
  const orderForm = document.getElementById("order-form");
  const nameInput = document.getElementById("name-input");
  const messageInput = document.getElementById("message-input");
  const fromInput = document.getElementById("from-input");
  const themeInput = document.getElementById("theme-input");
  const shareLink = document.getElementById("share-link");
  const copyStatus = document.getElementById("copy-status");
  const previewStatus = document.getElementById("preview-status");
  const giftEnabledInput = document.getElementById("gift-enabled");
  const giftFields = document.getElementById("gift-fields");
  const giftAmountSelect = document.getElementById("gift-amount-select");
  const customAmountField = document.getElementById("custom-amount-field");
  const customAmountInput = document.getElementById("custom-amount-input");
  const giftNoteInput = document.getElementById("gift-note-input");
  const demoPaymentStateInput = document.getElementById("demo-payment-state");
  const giftValidation = document.getElementById("gift-validation");
  const giftOffer = document.getElementById("gift-offer");
  const dialog = document.getElementById("gift-dialog");
  const claimButton = document.getElementById("claim-gift-button");
  const allowedAmounts = [500, 1000, 2000, 5000, 10000];
  const allowedDemoStates = ["pending", "paid", "failed", "claimed"];
  const demoGiftStoragePrefix = "evergreen-demo-gift-v1:";
  const editorMode = params.get("editor") === "1";
  const orderMode = !editorMode && params.get("order") === "1";
  const hasPersonalizedCard = ["name", "message", "from", "theme", "design", "card", "gift"]
    .some((key) => params.has(key));
  const homeMode = !editorMode && !orderMode && !hasPersonalizedCard;
  let deferredInstallPrompt = null;
  let currentValues = null;
  let activeDemoGiftId = params.get("gift");
  let activeDesign = initialDesign;

  function getParameter(key, fallback) {
    const value = params.get(key);
    return value && value.trim() ? value : fallback;
  }

  function getTheme(value) {
    const theme = (value || "").toLowerCase();
    return allowedThemes.includes(theme) ? theme : defaults.theme;
  }

  function getDesign(value) {
    return allowedDesigns.includes(value) ? value : defaults.design;
  }

  function formatMoney(cents) {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "USD"
    }).format(cents / 100);
  }

  function createDemoGiftId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }

    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  }

  function readDemoGift(id) {
    if (!id) {
      return null;
    }

    try {
      const saved = window.localStorage.getItem(`${demoGiftStoragePrefix}${id}`);
      if (!saved) {
        return null;
      }

      const gift = JSON.parse(saved);
      if (
        !gift ||
        gift.id !== id ||
        gift.enabled !== true ||
        !Number.isInteger(gift.amountCents) ||
        gift.amountCents < 100 ||
        gift.amountCents > 50000 ||
        typeof gift.sender !== "string" ||
        gift.sender.length > 60 ||
        typeof gift.note !== "string" ||
        gift.note.length > 180 ||
        !allowedDemoStates.includes(gift.status)
      ) {
        return null;
      }

      return gift;
    } catch (error) {
      return null;
    }
  }

  function saveDemoGift(gift) {
    try {
      window.localStorage.setItem(`${demoGiftStoragePrefix}${gift.id}`, JSON.stringify(gift));
      return true;
    } catch (error) {
      giftValidation.textContent = "This browser could not save the demo gift. Check browser storage settings and try again.";
      return false;
    }
  }

  function getFormValues() {
    let amountCents = 2000;
    let amountError = "";
    if (giftAmountSelect.value === "custom") {
      const amountText = customAmountInput.value.trim();
      const amount = Number(amountText);
      if (!/^\d+(\.\d{1,2})?$/.test(amountText) || !Number.isFinite(amount) || amount < 1 || amount > 500) {
        amountError = "Custom gifts must be between $1.00 and $500.00, with up to two decimal places.";
      } else {
        amountCents = Math.round(amount * 100);
      }
    } else {
      amountCents = Number(giftAmountSelect.value);
      if (!allowedAmounts.includes(amountCents)) {
        amountError = "Choose one of the listed gift amounts or enter a valid custom amount.";
      }
    }
    if (giftEnabledInput.checked && giftNoteInput.value.trim().length > 180) {
      amountError = "Gift notes must be 180 characters or fewer.";
    }

    return {
      name: nameInput.value.trim() || defaults.name,
      message: messageInput.value.trim() || defaults.message,
      from: fromInput.value.trim() || defaults.from,
      theme: getTheme(themeInput.value),
      design: getDesign(activeDesign),
      gift: {
        enabled: giftEnabledInput.checked,
        amountCents,
        amountError,
        note: giftNoteInput.value.trim(),
        status: ["pending", "paid", "failed"].includes(demoPaymentStateInput.value)
          ? demoPaymentStateInput.value
          : "pending"
      }
    };
  }

  function renderCard(values) {
    const newYear = values.theme === "newyear";
    document.getElementById("recipient").textContent = values.name;
    document.getElementById("message").textContent = values.message;
    document.getElementById("sender").textContent = values.from;
    document.getElementById("card-title").textContent = newYear ? "Happy New Year" : "Merry Christmas";
    document.getElementById("season-label").textContent = newYear
      ? "HERE'S TO A BRIGHTER YEAR AHEAD"
      : "THE MOST WONDERFUL TIME OF YEAR";
    card.dataset.theme = values.theme;
    card.dataset.design = getDesign(values.design);
    document.body.classList.toggle("theme-newyear", newYear);
    document.title = homeMode
      ? "Evergreen Greetings — Personal Holiday Cards"
      : newYear
        ? "A Happy New Year Greeting Made for You"
        : "A Christmas Greeting Made for You";

    const gift = values.gift;
    giftOffer.hidden = !gift || !gift.enabled;
    if (gift && gift.enabled) {
      document.getElementById("gift-offer-amount").textContent = gift.unavailable
        ? "Demo gift details unavailable"
        : formatMoney(gift.amountCents);
      document.getElementById("gift-offer-state").textContent = gift.unavailable
        ? "Open this demo link in the browser where its sender created it."
        : `${gift.status.toUpperCase()} · DEMO`;
    }
  }

  function createShareUrl(values) {
    const url = new URL(window.location.href);
    url.search = "";
    url.searchParams.set("name", values.name);
    url.searchParams.set("message", values.message);
    url.searchParams.set("from", values.from);
    url.searchParams.set("theme", values.theme);
    url.searchParams.set("design", getDesign(values.design));
    if (values.gift && values.gift.enabled && values.gift.id) {
      url.searchParams.set("gift", values.gift.id);
    }
    return url.href;
  }

  function setSelectedDesign(design, previewImmediately) {
    activeDesign = getDesign(design);
    document.querySelectorAll(".design-option").forEach((option) => {
      const selected = option.dataset.design === activeDesign;
      option.classList.toggle("is-selected", selected);
      option.setAttribute("aria-pressed", selected ? "true" : "false");
      option.querySelector(".design-select").textContent = selected ? "Selected" : "Select Design";
    });
    if (previewImmediately) {
      updatePreview();
    }
  }

  function setupDesignGallery() {
    setSelectedDesign(activeDesign, false);
    document.querySelectorAll(".design-option").forEach((option) => {
      option.addEventListener("click", () => {
        setSelectedDesign(option.dataset.design, true);
        previewStatus.textContent = "Design updated.";
      });
    });
  }

  function updatePreview() {
    const values = getFormValues();

    giftFields.hidden = !values.gift.enabled;
    customAmountField.hidden = giftAmountSelect.value !== "custom";
    giftValidation.textContent = "";
    const copyButton = document.getElementById("copy-button");

    if (values.gift.enabled && values.gift.amountError) {
      giftValidation.textContent = values.gift.amountError;
      copyButton.disabled = true;
      values.gift.enabled = false;
      values.gift.amountError = "";
      renderCard(values);
      shareLink.value = createShareUrl(values);
      copyStatus.textContent = "";
      return false;
    }

    copyButton.disabled = false;
    let canPreview = true;
    if (values.gift.enabled) {
      if (!activeDemoGiftId || !readDemoGift(activeDemoGiftId)) {
        activeDemoGiftId = createDemoGiftId();
      }
      const previousGift = readDemoGift(activeDemoGiftId);
      values.gift.id = activeDemoGiftId;
      values.gift.sender = values.from;
      if (previousGift && previousGift.status === "claimed") {
        values.gift.status = "claimed";
      }
      if (!saveDemoGift({
        id: activeDemoGiftId,
        enabled: true,
        amountCents: values.gift.amountCents,
        sender: values.from,
        note: values.gift.note,
        status: values.gift.status
      })) {
        values.gift.unavailable = true;
        values.gift.id = "";
        copyButton.disabled = true;
        canPreview = false;
      }
    } else {
      if (activeDemoGiftId) {
        try {
          window.localStorage.removeItem(`${demoGiftStoragePrefix}${activeDemoGiftId}`);
        } catch (error) {
          giftValidation.textContent = "This browser could not clear the demo gift. Check browser storage settings.";
        }
      }
      activeDemoGiftId = null;
    }

    renderCard(values);
    shareLink.value = createShareUrl(values);
    copyStatus.textContent = "";
    currentValues = values;
    return canPreview;
  }

  function showGiftDialog(gift) {
    const unavailable = !gift || gift.enabled !== true;
    document.getElementById("dialog-gift-amount").textContent = unavailable
      ? "Demo gift details unavailable"
      : formatMoney(gift.amountCents);
    document.getElementById("dialog-sender").textContent = unavailable
      ? "This demo gift is stored only in its creator's browser."
      : `With love, ${gift.sender}`;
    document.getElementById("dialog-note").hidden = unavailable || !gift.note;
    document.getElementById("dialog-note-text").textContent = unavailable ? "" : gift.note;

    const stateMessages = {
      pending: "Pending (DEMO): this gift has not been simulated as paid.",
      paid: "Paid (DEMO simulation): no real payment was processed.",
      claimed: "Claimed (DEMO): this gift was already claimed in this browser.",
      failed: "Failed (DEMO simulation): no payment or transfer occurred."
    };
    document.getElementById("dialog-gift-state").textContent = unavailable
      ? "Demo details are available only in the browser where this card was created. Real shared gifts require the configured backend."
      : stateMessages[gift.status];
    claimButton.disabled = unavailable || gift.status !== "paid";
    claimButton.textContent = gift && gift.status === "claimed" ? "Already claimed (DEMO)" : "Claim demo gift";
    dialog.showModal();
  }

  function claimDemoGift() {
    const gift = readDemoGift(activeDemoGiftId);
    if (!gift) {
      showGiftDialog(null);
      return;
    }

    if (gift.status !== "paid") {
      showGiftDialog(gift);
      return;
    }

    gift.status = "claimed";
    if (!saveDemoGift(gift)) {
      document.getElementById("dialog-gift-state").textContent =
        "The demo claim could not be saved in this browser. No payout was made.";
      return;
    }

    currentValues = { ...currentValues, gift };
    renderCard(currentValues);
    showGiftDialog(gift);
  }

  async function copyShareLink() {
    copyStatus.textContent = "";
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareLink.value);
        copyStatus.textContent = "Link copied. Ready to share!";
        return;
      }
    } catch (error) {
      // Try the local-file-compatible copy method below.
    }

    shareLink.focus();
    shareLink.select();
    shareLink.setSelectionRange(0, shareLink.value.length);
    const copied = document.execCommand("copy");
    copyStatus.textContent = copied
      ? "Link copied. Ready to share!"
      : "Couldn't copy automatically. Select and copy the link above.";
  }

  function createOrderRequestId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }

    return `eg-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  }

  function setupPricing() {
    const marketSelect = document.getElementById("pricing-market");
    const pricingGrid = document.getElementById("pricing-grid");
    const pricingStatus = document.getElementById("pricing-catalog-status");
    const catalog = window.EVERGREEN_PRICING;
    if (!marketSelect || !pricingGrid || !pricingStatus) {
      return;
    }

    if (!catalog || !catalog.markets || typeof catalog.markets !== "object") {
      pricingStatus.textContent = "Proposed pricing is unavailable. No checkout or payment is enabled.";
      console.error("[Evergreen pricing] The editable pricing catalog is missing or invalid.");
      return;
    }

    function renderPricing() {
      const market = catalog.markets[marketSelect.value];
      if (
        !market ||
        typeof market.label !== "string" ||
        !Array.isArray(market.packages) ||
        typeof market.currency !== "string" ||
        !/^[A-Z]{3}$/.test(market.currency) ||
        market.packages.some((item) =>
          !item ||
          typeof item.name !== "string" ||
          typeof item.price !== "number" ||
          !Number.isFinite(item.price) ||
          item.price < 0 ||
          !Array.isArray(item.features) ||
          !item.features.every((feature) => typeof feature === "string")
        )
      ) {
        pricingGrid.replaceChildren();
        pricingStatus.textContent = "Proposed pricing for this region is unavailable. No checkout or payment is enabled.";
        console.error("[Evergreen pricing] The selected catalog entry is invalid.", {
          market: marketSelect.value
        });
        return;
      }

      pricingGrid.replaceChildren();
      market.packages.forEach((item) => {
        const card = document.createElement("article");
        card.className = "pricing-card";
        const label = document.createElement("p");
        label.className = "proposal-label";
        label.textContent = "PROPOSED · INACTIVE";
        const title = document.createElement("h3");
        title.textContent = item.name;
        const amount = document.createElement("p");
        amount.className = "pricing-amount";
        amount.textContent = new Intl.NumberFormat(undefined, {
          style: "currency",
          currency: market.currency,
          minimumFractionDigits: market.currency === "PKR" ? 0 : 2,
          maximumFractionDigits: 2
        }).format(item.price);
        const currency = document.createElement("p");
        currency.className = "pricing-currency";
        currency.textContent = `${market.label} · ${market.currency}`;
        const description = document.createElement("p");
        description.className = "pricing-description";
        description.textContent = item.features.length
          ? "Suggested features:"
          : "Package features and final price require owner approval.";
        if (item.features.length) {
          const features = document.createElement("ul");
          features.className = "pricing-features";
          item.features.forEach((feature) => {
            const featureItem = document.createElement("li");
            featureItem.textContent = feature;
            features.appendChild(featureItem);
          });
          description.appendChild(features);
        }
        const requestLink = document.createElement("a");
        requestLink.className = "button button-secondary";
        requestLink.href = "?order=1";
        requestLink.textContent = "View order request";
        card.append(label, title, amount, currency, description, requestLink);
        pricingGrid.appendChild(card);
      });

      pricingStatus.textContent = "Proposal only — inactive and not approved. The order form does not charge or confirm payment.";
    }

    marketSelect.addEventListener("change", renderPricing);
    renderPricing();
  }

  function setupPwaInstall() {
    if ("serviceWorker" in navigator && window.isSecureContext) {
      navigator.serviceWorker.register("./service-worker.js", { scope: "./" })
        .catch((error) => {
          console.error("[Evergreen PWA] Service worker registration failed.", error);
        });
    }

    const installButton = document.getElementById("install-app-button");
    const installDialog = document.getElementById("install-dialog");
    const closeInstallDialog = document.getElementById("close-install-dialog");
    const doneInstallDialog = document.getElementById("install-instructions-done");
    if (!installButton || !installDialog) {
      return;
    }

    const isStandalone = window.matchMedia("(display-mode: standalone)").matches ||
      navigator.standalone === true;
    if (isStandalone) {
      return;
    }

    const isAppleMobile = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (isAppleMobile) {
      installButton.textContent = "Add to Home Screen";
      installButton.hidden = false;
      installButton.addEventListener("click", () => {
        installDialog.showModal();
      });
      closeInstallDialog.addEventListener("click", () => installDialog.close());
      doneInstallDialog.addEventListener("click", () => installDialog.close());
      return;
    }

    installButton.addEventListener("click", async () => {
      if (!deferredInstallPrompt) {
        return;
      }

      const installPrompt = deferredInstallPrompt;
      deferredInstallPrompt = null;
      try {
        await installPrompt.prompt();
        const choice = await installPrompt.userChoice;
        if (choice.outcome === "accepted") {
          installButton.hidden = true;
        }
      } catch (error) {
        console.error("[Evergreen PWA] Install prompt failed.", error);
      }
    });

    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      deferredInstallPrompt = event;
      installButton.textContent = "Install App";
      installButton.hidden = false;
    });
    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      installButton.hidden = true;
    });
  }

  function getConfiguredOrderEndpoint() {
    if (!ORDER_ENDPOINT.trim()) {
      return "";
    }

    try {
      const endpoint = new URL(ORDER_ENDPOINT);
      return endpoint.protocol === "https:" &&
        endpoint.hostname === "script.google.com" &&
        /^\/macros\/s\/[^/]+\/exec$/.test(endpoint.pathname)
        ? endpoint.href
        : "";
    } catch (error) {
      return "";
    }
  }

  function setOrderStatus(message, state) {
    const status = document.getElementById("order-status");
    status.textContent = message;
    status.dataset.state = state || "error";
  }

  function normalizeOrderValue(value) {
    return value
      .replace(/\r\n?/g, "\n")
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
      .trim();
  }

  function isValidDeliveryUrl(value, expected) {
    if (typeof value !== "string" || value.length > 8192) {
      return false;
    }

    try {
      const url = new URL(value);
      const keys = ["name", "message", "from", "theme", "design", "card"];
      const queryKeys = Array.from(url.searchParams.keys());
      if (
        url.origin !== DELIVERY_CARD_ORIGIN ||
        url.pathname !== DELIVERY_CARD_PATH ||
        url.username ||
        url.password ||
        url.port ||
        url.hash ||
        queryKeys.length !== keys.length ||
        !queryKeys.every((key) => keys.includes(key)) ||
        !keys.every((key) => url.searchParams.getAll(key).length === 1)
      ) {
        return false;
      }

      return url.searchParams.get("name") === normalizeOrderValue(expected.recipientName) &&
        url.searchParams.get("message") === normalizeOrderValue(expected.message) &&
        url.searchParams.get("from") === normalizeOrderValue(expected.senderName) &&
        url.searchParams.get("theme") === expected.occasion &&
        url.searchParams.get("design") === expected.design &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(url.searchParams.get("card") || "");
    } catch (error) {
      return false;
    }
  }

  function logOrderDiagnostic(stage, details) {
    console.info(`[Evergreen order] ${stage}`, details);
  }

  function isAppsScriptResponseOrigin(origin) {
    try {
      const responseOrigin = new URL(origin);
      return responseOrigin.protocol === "https:" &&
        !responseOrigin.port &&
        /^(?:[a-z0-9-]+-)?script\.googleusercontent\.com$/i.test(responseOrigin.hostname);
    } catch (error) {
      return false;
    }
  }

  function isOrderResponseFrameSource(source, responseFrame) {
    if (!source || !responseFrame.contentWindow) {
      return false;
    }

    const pendingWindows = [responseFrame.contentWindow];
    const visitedWindows = new Set();
    while (pendingWindows.length) {
      const frameWindow = pendingWindows.pop();
      if (frameWindow === source) {
        return true;
      }
      if (visitedWindows.has(frameWindow)) {
        continue;
      }
      visitedWindows.add(frameWindow);

      try {
        for (let index = 0; index < frameWindow.frames.length; index += 1) {
          pendingWindows.push(frameWindow.frames[index]);
        }
      } catch (error) {
        // Cross-origin frame access is expected to fail closed.
      }
    }

    return false;
  }

  function setupOrderForm() {
    const endpoint = getConfiguredOrderEndpoint();
    const endpointNote = document.getElementById("order-endpoint-note");
    const requestId = document.getElementById("order-request-id");
    const orderFields = document.getElementById("order-fields");
    const submitButton = document.getElementById("place-order-button");
    const resetButton = orderForm.querySelector('button[type="reset"]');
    const responseFrame = document.getElementById("order-response-frame");
    const honeypot = document.getElementById("order-website");
    const orderRecipient = document.getElementById("order-recipient-name");
    const orderOccasion = document.getElementById("order-occasion");
    const orderMessage = document.getElementById("order-message");
    const orderSender = document.getElementById("order-sender-name");
    const orderDesign = document.getElementById("order-design");
    const deliveryShare = document.getElementById("delivery-share");
    const deliveryUrlInput = document.getElementById("delivery-url");
    const deliveryShareStatus = document.getElementById("delivery-share-status");
    const nativeShareButton = document.getElementById("native-share-card");
    const whatsappShareLink = document.getElementById("share-whatsapp");
    const facebookShareLink = document.getElementById("share-facebook");
    let activeSubmissionKey = "";
    let isSubmitting = false;
    let timeoutId = 0;
    let submissionStartedAt = 0;
    let responseFrameLoadObserved = false;
    let responseMessagesSeen = 0;
    let validOriginMessagesSeen = 0;
    let matchedKeyMessagesSeen = 0;

    requestId.value = createOrderRequestId();
    orderRecipient.value = getParameter("name", "");
    orderOccasion.value = getTheme(params.get("theme"));
    orderMessage.value = getParameter("message", "");
    orderSender.value = getParameter("from", "");
    orderDesign.value = getDesign(params.get("design"));

    function getDeliveryShareText() {
      const occasion = orderOccasion.value === "newyear" ? "New Year" : "Christmas";
      return `A personalized ${occasion} greeting for ${normalizeOrderValue(orderRecipient.value)}.`;
    }

    function prepareDeliveryShare(url) {
      const shareText = getDeliveryShareText();
      deliveryUrlInput.value = url;
      deliveryShareStatus.textContent = "";
      deliveryShare.hidden = false;
      nativeShareButton.hidden = typeof navigator.share !== "function";
      whatsappShareLink.href = `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${url}`)}`;
      facebookShareLink.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
    }

    async function copyDeliveryUrl() {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(deliveryUrlInput.value);
          return true;
        }
      } catch (error) {
        logOrderDiagnostic("delivery-copy-clipboard-failed", {
          errorName: error && typeof error.name === "string" ? error.name : "unknown"
        });
      }

      try {
        deliveryUrlInput.focus();
        deliveryUrlInput.select();
        deliveryUrlInput.setSelectionRange(0, deliveryUrlInput.value.length);
        return document.execCommand("copy");
      } catch (error) {
        logOrderDiagnostic("delivery-copy-fallback-failed", {
          errorName: error && typeof error.name === "string" ? error.name : "unknown"
        });
        return false;
      }
    }

    async function shareDeliveryLink(platform) {
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({
            title: "A personalized holiday greeting",
            text: getDeliveryShareText(),
            url: deliveryUrlInput.value
          });
          deliveryShareStatus.textContent = platform
            ? `The device share sheet closed. Confirm sharing in ${platform}; this site cannot verify or automatically post it.`
            : "The device share sheet closed. This site cannot verify that the card was delivered.";
          return;
        } catch (error) {
          if (error && error.name === "AbortError") {
            deliveryShareStatus.textContent = "Sharing was cancelled. No post was made.";
            return;
          }
          logOrderDiagnostic("delivery-native-share-failed", {
            platform: platform || "device",
            errorName: error && typeof error.name === "string" ? error.name : "unknown"
          });
        }
      }

      const copied = await copyDeliveryUrl();
      deliveryShareStatus.textContent = platform
        ? copied
          ? `Link copied. Open ${platform} and paste or share it manually; nothing was posted automatically.`
          : `Open ${platform} and copy the link above to share it manually; nothing was posted automatically.`
        : copied
          ? "Link copied. Choose a sharing app and paste it there."
          : "Native sharing is unavailable. Copy the link above to share your card.";
    }

    document.getElementById("copy-delivery-link").addEventListener("click", async () => {
      const copied = await copyDeliveryUrl();
      deliveryShareStatus.textContent = copied
        ? "Personalized card link copied."
        : "Couldn't copy automatically. Select and copy the link above.";
    });
    nativeShareButton.addEventListener("click", () => {
      shareDeliveryLink("");
    });
    deliveryShare.querySelectorAll("[data-manual-share]").forEach((button) => {
      button.addEventListener("click", () => {
        shareDeliveryLink(button.dataset.manualShare);
      });
    });

    if (endpoint) {
      orderForm.method = "post";
      orderForm.action = endpoint;
      endpointNote.hidden = true;
    } else if (ORDER_ENDPOINT.trim()) {
      endpointNote.textContent = "The Apps Script URL is invalid. No order has been sent; configure the HTTPS /exec URL in script.js.";
    }

    function unlockForm() {
      orderFields.disabled = false;
      submitButton.disabled = false;
      resetButton.disabled = false;
      submitButton.textContent = "Place Order";
    }

    function rotateRequestKey() {
      if (isSubmitting || orderFields.disabled) {
        return;
      }
      requestId.value = createOrderRequestId();
      activeSubmissionKey = "";
      setOrderStatus("", "");
    }

    responseFrame.addEventListener("load", () => {
      if (!isSubmitting) {
        return;
      }

      responseFrameLoadObserved = true;
      logOrderDiagnostic("response-frame-loaded", {
        elapsedMs: Date.now() - submissionStartedAt
      });
    });

    orderForm.addEventListener("input", rotateRequestKey);
    orderForm.addEventListener("change", rotateRequestKey);
    orderForm.addEventListener("reset", (event) => {
      if (isSubmitting) {
        event.preventDefault();
        return;
      }

      window.setTimeout(() => {
        unlockForm();
        requestId.value = createOrderRequestId();
        activeSubmissionKey = "";
        setOrderStatus("", "");
      }, 0);
    });

    orderForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (isSubmitting || orderFields.disabled) {
        return;
      }

      if (!orderForm.reportValidity()) {
        return;
      }
      if (!endpoint) {
        setOrderStatus("Order submission is not connected. No order has been sent or saved. The site owner must configure the Apps Script endpoint first.", "error");
        return;
      }
      if (honeypot.value.trim()) {
        setOrderStatus("This submission could not be accepted. Please reload the form and try again.", "error");
        return;
      }

      activeSubmissionKey = requestId.value;
      isSubmitting = true;
      deliveryShare.hidden = true;
      submissionStartedAt = Date.now();
      responseFrameLoadObserved = false;
      responseMessagesSeen = 0;
      validOriginMessagesSeen = 0;
      matchedKeyMessagesSeen = 0;
      logOrderDiagnostic("submission-started", {
        endpointConfigured: Boolean(endpoint),
        submissionKeyPresent: Boolean(activeSubmissionKey),
        responseFrameNamed: Boolean(responseFrame.name)
      });
      submitButton.disabled = true;
      resetButton.disabled = true;
      submitButton.textContent = "Submitting...";
      setOrderStatus("Submitting your order securely. Please wait for confirmation.", "pending");

      timeoutId = window.setTimeout(() => {
        if (!isSubmitting) {
          return;
        }
        isSubmitting = false;
        unlockForm();
        logOrderDiagnostic("confirmation-timeout", {
          elapsedMs: Date.now() - submissionStartedAt,
          responseFrameLoadObserved,
          responseMessagesSeen,
          validOriginMessagesSeen,
          matchedKeyMessagesSeen
        });
        setOrderStatus("No server confirmation was received. Your order is not confirmed. You can retry with the same details; duplicate requests are protected.", "error");
      }, 30000);

      try {
        orderForm.target = responseFrame.name;
        HTMLFormElement.prototype.submit.call(orderForm);
        orderFields.disabled = true;
        logOrderDiagnostic("form-post-started", { targetConfigured: orderForm.target === responseFrame.name });
      } catch (error) {
        window.clearTimeout(timeoutId);
        isSubmitting = false;
        unlockForm();
        logOrderDiagnostic("form-post-threw", {
          errorName: error && typeof error.name === "string" ? error.name : "unknown"
        });
        setOrderStatus("The order could not be sent. No confirmation was received; please try again.", "error");
      }
    });

    window.addEventListener("message", (event) => {
      const originAllowed = isAppsScriptResponseOrigin(event.origin);
      const sourceInResponseFrame = isOrderResponseFrameSource(event.source, responseFrame);
      if (!originAllowed || !sourceInResponseFrame) {
        const originHost = (() => {
          try {
            return new URL(event.origin).hostname;
          } catch (error) {
            return "invalid";
          }
        })();
        responseMessagesSeen += 1;
        logOrderDiagnostic("message-rejected-origin-or-source", {
          originHost,
          originAllowed,
          sourceInResponseFrame
        });
        return;
      }

      responseMessagesSeen += 1;
      validOriginMessagesSeen += 1;
      const result = event.data;
      const isObject = Boolean(result) && typeof result === "object" && !Array.isArray(result);
      const typeValid = isObject && result.type === "evergreen-order-result";
      const keyPresent = isObject && typeof result.submissionKey === "string" && result.submissionKey.length > 0;
      const keyMatches = keyPresent && Boolean(activeSubmissionKey) && result.submissionKey === activeSubmissionKey;
      const orderIdValid = isObject && typeof result.orderId === "string" && /^EG-\d{8}-[A-F0-9-]{36}$/.test(result.orderId);
      const deliveryUrlValid = isObject && isValidDeliveryUrl(result.deliveryUrl, {
        recipientName: orderRecipient.value,
        message: orderMessage.value,
        senderName: orderSender.value,
        occasion: orderOccasion.value,
        design: orderDesign.value
      });
      if (keyMatches) {
        matchedKeyMessagesSeen += 1;
      }
      logOrderDiagnostic("message-received", {
        originAllowed,
        sourceInResponseFrame,
        typeValid,
        successFlagValid: isObject && typeof result.success === "boolean",
        duplicateFlagValid: isObject && typeof result.duplicate === "boolean",
        keyPresent,
        keyMatches,
        orderIdValid,
        deliveryUrlValid,
        messageFieldValid: isObject && typeof result.message === "string" && result.message.length <= 240
      });

      if (
        !isObject ||
        !typeValid ||
        typeof result.success !== "boolean" ||
        typeof result.duplicate !== "boolean" ||
        typeof result.orderId !== "string" ||
        typeof result.message !== "string" ||
        result.message.length > 240 ||
        !activeSubmissionKey ||
        !keyMatches
      ) {
        return;
      }

      window.clearTimeout(timeoutId);
      isSubmitting = false;
      logOrderDiagnostic("correlated-response-accepted", {
        success: result.success,
        duplicate: result.duplicate,
        orderIdValid
      });
      resetButton.disabled = false;
      submitButton.textContent = "Place Order";

      if (result.success && orderIdValid && deliveryUrlValid) {
        orderFields.disabled = true;
        submitButton.disabled = true;
        resetButton.disabled = true;
        prepareDeliveryShare(result.deliveryUrl);
        const duplicateText = result.duplicate ? " This was already saved." : "";
        setOrderStatus(`Order ${result.orderId} was confirmed and saved.${duplicateText} Your personalized card link is ready below. No payment was collected (Not configured / Unpaid).`, "success");
        activeSubmissionKey = "";
        return;
      }

      if (result.success) {
        orderFields.disabled = true;
        submitButton.disabled = true;
        resetButton.disabled = true;
        activeSubmissionKey = "";
        logOrderDiagnostic("confirmed-response-missing-valid-delivery-link", {
          orderIdValid,
          deliveryUrlValid
        });
        setOrderStatus("The server confirmed that your order was saved, but its personalized delivery link could not be verified. Do not resubmit; contact the store owner for help.", "error");
        return;
      }

      unlockForm();
      activeSubmissionKey = "";
      logOrderDiagnostic("server-rejected-order", { messagePresent: Boolean(result.message.trim()) });
      setOrderStatus(
        !result.success && typeof result.message === "string" &&
          result.message.trim() && result.message.length <= 240
          ? result.message
          : "The server response could not confirm the order. Please try again; retries with the same details are protected.",
        "error"
      );
    });
  }

  const requestedDemoGiftId = activeDemoGiftId;
  const initialDemoGift = readDemoGift(requestedDemoGiftId);
  if (editorMode && !initialDemoGift) {
    activeDemoGiftId = null;
  }

  currentValues = {
    name: getParameter("name", defaults.name),
    message: getParameter("message", defaults.message),
    from: getParameter("from", defaults.from),
    theme: getTheme(params.get("theme")),
    design: initialDesign,
    gift: initialDemoGift || (!editorMode && requestedDemoGiftId
      ? { enabled: true, unavailable: true, status: "pending" }
      : null)
  };

  document.body.classList.toggle("home-mode", homeMode);
  renderCard(currentValues);

  if (editorMode) {
    editorPanel.hidden = false;
    document.getElementById("editor-link").hidden = true;
    nameInput.value = currentValues.name;
    messageInput.value = currentValues.message;
    fromInput.value = currentValues.from;
    themeInput.value = currentValues.theme;
    activeDesign = getDesign(currentValues.design);
    setupDesignGallery();
    if (initialDemoGift) {
      giftEnabledInput.checked = true;
      giftFields.hidden = false;
      giftNoteInput.value = initialDemoGift.note;
      if (allowedAmounts.includes(initialDemoGift.amountCents)) {
        giftAmountSelect.value = String(initialDemoGift.amountCents);
      } else {
        giftAmountSelect.value = "custom";
        customAmountInput.value = (initialDemoGift.amountCents / 100).toFixed(2);
        customAmountField.hidden = false;
      }
      demoPaymentStateInput.value = initialDemoGift.status === "claimed"
        ? "paid"
        : initialDemoGift.status;
    }
    shareLink.value = createShareUrl(currentValues);
  } else {
    const editorUrl = new URL(window.location.href);
    editorUrl.searchParams.delete("order");
    editorUrl.searchParams.set("editor", "1");
    document.getElementById("editor-link").href = editorUrl.href;
  }

  const orderUrl = new URL(window.location.href);
  orderUrl.searchParams.delete("editor");
  orderUrl.searchParams.set("order", "1");
  document.getElementById("order-link").href = orderUrl.href;
  if (orderMode) {
    orderPanel.hidden = false;
    document.getElementById("editor-link").hidden = true;
    document.getElementById("order-link").hidden = true;
  }

  const backUrl = new URL(window.location.href);
  backUrl.searchParams.delete("editor");
  backUrl.searchParams.delete("order");
  document.getElementById("back-link").href = backUrl.href;
  document.getElementById("order-back-link").href = backUrl.href;

  setupOrderForm();
  setupPwaInstall();
  setupPricing();

  if (editorMode) {
    function handleLivePreview() {
      previewStatus.textContent = "";
      updatePreview();
    }

    form.addEventListener("input", handleLivePreview);
    form.addEventListener("change", handleLivePreview);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      previewStatus.textContent = updatePreview() ? "Greeting preview updated." : "";
    });
    form.addEventListener("reset", (event) => {
      event.preventDefault();
      nameInput.value = defaults.name;
      messageInput.value = defaults.message;
      fromInput.value = defaults.from;
      themeInput.value = defaults.theme;
      activeDesign = defaults.design;
      setSelectedDesign(activeDesign, false);
      giftEnabledInput.checked = false;
      giftFields.hidden = true;
      giftAmountSelect.value = "2000";
      customAmountInput.value = "";
      customAmountField.hidden = true;
      giftNoteInput.value = "";
      demoPaymentStateInput.value = "pending";
      updatePreview();
      previewStatus.textContent = "";
    });
    document.getElementById("copy-button").addEventListener("click", copyShareLink);
  }

  document.getElementById("receive-gift-button").addEventListener("click", () => {
    showGiftDialog(readDemoGift(activeDemoGiftId));
  });
  document.getElementById("close-gift-dialog").addEventListener("click", () => {
    dialog.close();
  });
  claimButton.addEventListener("click", claimDemoGift);

  if (snowContainer && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (let index = 0; index < 42; index += 1) {
      const flake = document.createElement("span");
      flake.className = "flake";
      flake.textContent = "❄";
      flake.style.left = `${Math.random() * 100}%`;
      flake.style.animationDuration = `${Math.random() * 7 + 7}s`;
      flake.style.animationDelay = `${Math.random() * -12}s`;
      flake.style.fontSize = `${Math.random() * 8 + 7}px`;
      snowContainer.appendChild(flake);
    }
  }
})();
