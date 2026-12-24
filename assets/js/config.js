/* Double Eagle Financial — site configuration
   ----------------------------------------------------------------------
   EDIT THIS FILE BEFORE LAUNCH. Nothing here is secret; it contains only
   public endpoint URLs. Never put API keys or credentials in this file.
   ---------------------------------------------------------------------- */
window.DE_CONFIG = {

  /* Where form submissions are POSTed as JSON.
     Works with Formspree, Basin, Netlify Forms (function), Make.com or
     Zapier catch hooks, or your own endpoint.
     Example: "https://hook.us1.make.com/xxxxxxxxxxxxx"
     Leave empty and forms will show a clear configuration error instead of
     silently discarding leads. */
  formEndpoint: "https://formspree.io/f/xljrovea",

  /* Scheduling link (Calendly / SavvyCal / Cal.com / TidyCal).
     Set this and the "Book a call" buttons will point straight at it.
     Leave empty to keep visitors on the on-site qualification form. */
  bookingUrl: "https://calendly.com/double-eagle-financial/profit-leak-audit-call",

  /* Stripe Payment Links (they start with https://buy.stripe.com/).
     In Stripe, set each link to send people to
     https://www.doubleeaglefinancial.com/welcome.html after they pay.
     Leave one empty and that plan falls back to "I'll email you a payment link". */
  payments: {
    standard: "https://buy.stripe.com/eVq4gscX6gsZg7t5551RC02",   // $500 a month
    plus: "https://buy.stripe.com/28E28kaOY3Gd6wT7dd1RC03",       // $800 a month
    cleanup: "https://buy.stripe.com/dRmcMY9KUgsZ08vapp1RC04"     // $1,200 one time, counts toward the catch-up total
  },

  /* Private upload link for statements (a Dropbox "file request" link works:
     clients upload without an account and can't see anyone else's files).
     Leave empty and the page says the link is coming by email. */
  uploadUrl: "https://www.dropbox.com/request/6dse89pfjd3khtnae39y",

  /* Business contact details — used in structured data and mailto links. */
  email: "hello@doubleeaglefinancial.com",
  phone: "(662) 506-2041",

  /* Optional analytics. Leave empty to run without any tracking scripts. */
  /* Cloudflare Web Analytics: free, no cookies. Paste the token from the
     snippet Cloudflare shows (it is public). Empty means no counting. */
  cloudflareToken: "",
  ga4MeasurementId: "",
  gtmContainerId: ""
};

/* If a booking URL is configured, upgrade on-page booking buttons to use it. */
(function () {
  var url = window.DE_CONFIG.bookingUrl;
  if (!url) return;
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-booking-link]").forEach(function (a) {
      a.setAttribute("href", url);
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener");
    });
  });
})();
