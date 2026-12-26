document.addEventListener("DOMContentLoaded", () => {
  initializeWhatsAppChooser();
  initializeScrollReveals();
  initializeContactForm();
  initializeSearchBranding();
});

function initializeSearchBranding() {
  const organizationName = "Circle of Friends Upliftment Centre";
  const pagePath = window.location.pathname === "/index.html"
    ? "/"
    : window.location.pathname;
  const pageUrl = new URL(pagePath, window.location.origin).href;
  const logoUrl = new URL("/assets/images/logo.jpeg", window.location.origin).href;
  const description = document.querySelector('meta[name="description"]')?.content || organizationName;

  const openGraph = {
    "og:type": "website",
    "og:url": pageUrl,
    "og:title": document.title,
    "og:description": description,
    "og:image": logoUrl
  };
  Object.entries(openGraph).forEach(([property, content]) => {
    let meta = document.querySelector(`meta[property="${property}"]`);
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("property", property);
      document.head.append(meta);
    }
    meta.content = content;
  });

  const socialCard = {
    "twitter:card": "summary",
    "twitter:title": document.title,
    "twitter:description": description,
    "twitter:image": logoUrl
  };
  Object.entries(socialCard).forEach(([name, content]) => {
    let meta = document.querySelector(`meta[name="${name}"]`);
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = name;
      document.head.append(meta);
    }
    meta.content = content;
  });
}

function initializeWhatsAppChooser() {
  const widget = document.querySelector(".whatsapp-widget");
  const toggle = widget?.querySelector(".whatsapp-float");
  const options = widget?.querySelector(".whatsapp-options");

  if (!widget || !toggle || !options) return;

  function setExpanded(isExpanded, returnFocus = false) {
    toggle.setAttribute("aria-expanded", String(isExpanded));
    options.hidden = !isExpanded;
    if (!isExpanded && returnFocus) toggle.focus();
  }

  toggle.addEventListener("click", () => {
    const isExpanded = toggle.getAttribute("aria-expanded") === "true";
    setExpanded(!isExpanded);
  });

  options.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a[href]")) {
      setExpanded(false, true);
    }
  });

  document.addEventListener("click", (event) => {
    if (
      toggle.getAttribute("aria-expanded") === "true" &&
      event.target instanceof Node &&
      !widget.contains(event.target)
    ) {
      setExpanded(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || toggle.getAttribute("aria-expanded") !== "true") return;
    event.preventDefault();
    setExpanded(false, true);
  });
}

function initializeScrollReveals() {
  const revealItems = Array.from(document.querySelectorAll("[data-reveal]"));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      currentObserver.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

  revealItems.forEach((item) => observer.observe(item));
}

function initializeContactForm() {
  const contactForm = document.querySelector("#contact-form");
  if (!contactForm) return;

  const submitButton = contactForm.querySelector('button[type="submit"]');
  const status = document.querySelector("#contact-form-status");
  if (!submitButton || !status) return;

  const originalButtonText = submitButton.textContent;

  contactForm.addEventListener("submit", () => {
    submitButton.disabled = true;
    submitButton.textContent = "Sending…";
    status.textContent = "Sending your message. Please wait.";
  });

  window.addEventListener("pageshow", () => {
    submitButton.disabled = false;
    submitButton.textContent = originalButtonText;
    status.textContent = "";
  });
}
