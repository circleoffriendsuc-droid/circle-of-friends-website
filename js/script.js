document.addEventListener("DOMContentLoaded", () => {
  initializeNavigation();
  initializeScrollReveals();
  initializeContactForm();
  initializeSearchBranding();
});

function initializeSearchBranding() {
  const organizationName = "Circle of Friends Upliftment Centre";
  const canonicalPath = window.location.pathname === "/index.html"
    ? "/"
    : window.location.pathname;
  const canonicalUrl = new URL(canonicalPath, window.location.origin).href;
  const logoUrl = new URL("/assets/images/logo.jpeg", window.location.origin).href;
  const description = document.querySelector('meta[name="description"]')?.content || organizationName;

  let canonicalLink = document.querySelector('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement("link");
    canonicalLink.rel = "canonical";
    document.head.append(canonicalLink);
  }
  canonicalLink.href = canonicalUrl;

  const openGraph = {
    "og:type": "website",
    "og:url": canonicalUrl,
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

  if (canonicalPath !== "/" && !canonicalPath.endsWith("/index.html")) return;

  const organizationId = `${window.location.origin}/#organization`;
  const websiteId = `${window.location.origin}/#website`;
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": organizationId,
        name: organizationName,
        alternateName: "COFUC",
        url: `${window.location.origin}/`,
        logo: {
          "@type": "ImageObject",
          url: logoUrl,
          width: 640,
          height: 640
        }
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: `${window.location.origin}/`,
        name: organizationName,
        alternateName: "COFUC",
        publisher: { "@id": organizationId }
      }
    ]
  };
  const schema = document.createElement("script");
  schema.type = "application/ld+json";
  schema.textContent = JSON.stringify(structuredData);
  document.head.append(schema);
}

function initializeNavigation() {
  const menuToggle = document.querySelector("[data-menu-toggle]");
  const navigation = document.querySelector("[data-site-nav]");
  const backdrop = document.querySelector("[data-nav-backdrop]");

  if (!menuToggle || !navigation || !backdrop) return;

  const navigationLinks = Array.from(navigation.querySelectorAll("a[href]"));

  function setExpanded(isExpanded, returnFocus = true) {
    menuToggle.setAttribute("aria-expanded", String(isExpanded));
    menuToggle.setAttribute("aria-label", isExpanded ? "Close navigation" : "Open navigation");
    navigation.classList.toggle("is-open", isExpanded);
    backdrop.hidden = !isExpanded;
    document.body.classList.toggle("navigation-open", isExpanded);
    navigation.inert = !isExpanded;

    if (isExpanded) {
      const currentLink = navigation.querySelector('[aria-current="page"]');
      (currentLink || navigationLinks[0] || navigation).focus();
    } else if (returnFocus) {
      menuToggle.focus();
    }
  }

  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    setExpanded(!isExpanded);
  });

  backdrop.addEventListener("click", () => setExpanded(false));
  navigationLinks.forEach((link) => {
    link.addEventListener("click", () => setExpanded(false, false));
  });

  document.addEventListener("keydown", (event) => {
    if (menuToggle.getAttribute("aria-expanded") !== "true") return;

    if (event.key === "Escape") {
      event.preventDefault();
      setExpanded(false);
      return;
    }

    if (event.key !== "Tab" || navigationLinks.length === 0) return;

    const firstLink = navigationLinks[0];
    const lastLink = navigationLinks[navigationLinks.length - 1];
    if (event.shiftKey && document.activeElement === firstLink) {
      event.preventDefault();
      lastLink.focus();
    } else if (!event.shiftKey && document.activeElement === lastLink) {
      event.preventDefault();
      firstLink.focus();
    }
  });

  setExpanded(false, false);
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
