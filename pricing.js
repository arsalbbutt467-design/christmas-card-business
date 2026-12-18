"use strict";

window.EVERGREEN_PRICING = Object.freeze({
  approvalStatus: "proposed-not-approved",
  active: false,
  markets: {
    PK: {
      label: "Pakistan",
      currency: "PKR",
      packages: [
        { name: "Basic", price: 199, features: [] },
        { name: "Premium", price: 399, features: [] },
        { name: "Luxury", price: 599, features: [] }
      ]
    },
    INTL: {
      label: "International",
      currency: "USD",
      packages: [
        { name: "Basic", price: 2.99, features: [] },
        { name: "Premium", price: 4.99, features: [] },
        { name: "Luxury", price: 7.99, features: [] }
      ]
    }
  }
});
