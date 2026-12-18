"use strict";

(() => {
  const config = window.EVERGREEN_CONTACT;
  document.querySelectorAll("[data-contact-channels]").forEach((container) => {
    const status = document.createElement("p");
    status.className = "contact-channel-status";
    status.setAttribute("role", "status");
    const links = document.createElement("div");
    links.className = "contact-channel-links";
    let channelCount = 0;

    if (!config || typeof config !== "object") {
      status.textContent = "Business contact details are not configured.";
      console.error("[Evergreen contact] Contact configuration is missing.");
      container.replaceChildren(status, links);
      return;
    }

    if (typeof config.businessEmail === "string" && config.businessEmail.trim()) {
      const email = config.businessEmail.trim();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && !/[\r\n]/.test(email)) {
        const emailLink = document.createElement("a");
        emailLink.className = "button button-secondary";
        emailLink.href = `mailto:${email}`;
        emailLink.textContent = `Email ${email}`;
        links.appendChild(emailLink);
        channelCount += 1;
      } else {
        console.error("[Evergreen contact] The configured business email is invalid.");
      }
    }

    if (typeof config.whatsappUrl === "string" && config.whatsappUrl.trim()) {
      try {
        const whatsappUrl = new URL(config.whatsappUrl.trim());
        if (
          whatsappUrl.protocol === "https:" &&
          whatsappUrl.hostname === "wa.me" &&
          !whatsappUrl.port &&
          !whatsappUrl.username &&
          !whatsappUrl.password &&
          /^\/\d{8,15}$/.test(whatsappUrl.pathname)
        ) {
          const whatsappLink = document.createElement("a");
          whatsappLink.className = "button button-secondary";
          whatsappLink.href = whatsappUrl.href;
          whatsappLink.target = "_blank";
          whatsappLink.rel = "noopener noreferrer";
          whatsappLink.textContent = "WhatsApp";
          links.appendChild(whatsappLink);
          channelCount += 1;
        } else {
          console.error("[Evergreen contact] The configured WhatsApp URL is invalid.");
        }
      } catch (error) {
        console.error("[Evergreen contact] The configured WhatsApp URL is invalid.", {
          errorName: error && typeof error.name === "string" ? error.name : "unknown"
        });
      }
    }

    status.textContent = channelCount
      ? "Use a configured business contact channel below."
      : "Business email and WhatsApp are not configured.";
    container.replaceChildren(status, links);
  });
})();
