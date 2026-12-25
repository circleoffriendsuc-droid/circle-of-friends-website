document.addEventListener("DOMContentLoaded", initializeGallery);

function initializeGallery() {
  const grid = document.querySelector("#galleryGrid");
  const status = document.querySelector("#galleryStatus");
  const filterContainer = document.querySelector("#galleryFilters");
  const loadMoreButton = document.querySelector("#galleryLoadMore");
  const modal = document.querySelector("#imageModal");
  const modalImage = document.querySelector("#modalImg");
  const modalFallback = document.querySelector("#modalFallback");
  const modalCaption = document.querySelector("#modalCaption");

  if (!grid || !status || !filterContainer || !loadMoreButton || !modal || !modalImage || !modalFallback || !modalCaption) return;

  const batchSize = 24;
  let galleryItems = [];
  let visibleItems = [];
  let displayLimit = 0;
  let currentIndex = 0;
  let lastFocusedElement = null;
  let touchStartX = 0;

  const closeButton = modal.querySelector("[data-lightbox-close]");
  const previousButton = modal.querySelector("[data-lightbox-prev]");
  const nextButton = modal.querySelector("[data-lightbox-next]");
  const fallbackMessage = "Image currently unavailable.";

  function safeImageUrl(value) {
    if (typeof value !== "string" || value.trim() === "") return null;

    try {
      const url = new URL(value, document.baseURI);
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
    } catch {
      return null;
    }
  }

  function validDimension(value, fallback) {
    return Number.isInteger(value) && value > 0 && value <= 10000 ? value : fallback;
  }

  function normalizePhoto(photo) {
    if (!photo || typeof photo !== "object") return null;

    const image = safeImageUrl(photo.image);
    if (!image) return null;

    const webp = safeImageUrl(photo.webp);
    const thumb = safeImageUrl(photo.thumb);
    const alt = typeof photo.alt === "string" && photo.alt.trim()
      ? photo.alt.trim().slice(0, 300)
      : "Gallery image";
    const category = typeof photo.category === "string" ? photo.category.trim().slice(0, 80) : "";

    return {
      image,
      webp,
      thumb,
      displayImage: webp || image,
      alt,
      category,
      width: validDimension(photo.width, 1200),
      height: validDimension(photo.height, 900)
    };
  }

  function showUnavailableImage(image, fallback, message = fallbackMessage) {
    image.hidden = true;
    fallback.textContent = message;
    fallback.hidden = false;
  }

  function createGalleryButton(photo, index) {
    const button = document.createElement("button");
    button.className = "gallery-item";
    button.type = "button";
    button.setAttribute("aria-label", `Open photo ${index + 1}: ${photo.alt}`);
    button.setAttribute("aria-haspopup", "dialog");

    const picture = document.createElement("picture");
    if (photo.webp) {
      const source = document.createElement("source");
      source.type = "image/webp";
      source.srcset = photo.webp;
      picture.append(source);
    }

    const image = document.createElement("img");
    image.src = photo.thumb || photo.image;
    image.alt = photo.alt;
    image.width = photo.width;
    image.height = photo.height;
    image.loading = "lazy";
    image.decoding = "async";

    const fallback = document.createElement("span");
    fallback.className = "image-unavailable";
    fallback.textContent = fallbackMessage;
    fallback.hidden = true;

    let triedOriginal = image.src === photo.image;
    image.addEventListener("error", () => {
      if (!triedOriginal) {
        triedOriginal = true;
        picture.querySelectorAll("source").forEach((source) => source.removeAttribute("srcset"));
        image.src = photo.image;
        return;
      }

      showUnavailableImage(image, fallback);
      button.setAttribute("aria-label", `Photo unavailable: ${photo.alt}`);
    });

    picture.append(image);
    button.append(picture, fallback);
    button.addEventListener("click", () => openLightbox(index, button));
    return button;
  }

  function renderGallery(reset = true) {
    if (reset) {
      grid.replaceChildren();
      displayLimit = Math.min(batchSize, visibleItems.length);
    }

    for (let index = grid.children.length; index < displayLimit; index += 1) {
      grid.append(createGalleryButton(visibleItems[index], index));
    }

    const displayedCount = grid.children.length;
    status.textContent = visibleItems.length
      ? `Showing ${displayedCount} of ${visibleItems.length} photos.`
      : "No photos are available in this category.";
    loadMoreButton.hidden = displayedCount >= visibleItems.length;
    if (!loadMoreButton.hidden) {
      const remainingCount = visibleItems.length - displayedCount;
      loadMoreButton.textContent = `Load ${Math.min(batchSize, remainingCount)} more photos`;
    }
  }

  function createFilterButton(label, category, isSelected) {
    const button = document.createElement("button");
    button.className = "gallery-filter";
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-pressed", String(isSelected));
    button.addEventListener("click", () => {
      filterContainer.querySelectorAll(".gallery-filter").forEach((filter) => {
        filter.setAttribute("aria-pressed", String(filter === button));
      });
      visibleItems = category === null
        ? galleryItems
        : galleryItems.filter((photo) => photo.category === category);
      renderGallery();
    });
    return button;
  }

  function renderFilters() {
    const categories = [...new Set(galleryItems.map((photo) => photo.category).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second));

    filterContainer.replaceChildren();
    if (categories.length === 0) {
      filterContainer.hidden = true;
      return;
    }

    filterContainer.hidden = false;
    filterContainer.append(createFilterButton("All photos", null, true));
    categories.forEach((category) => {
      filterContainer.append(createFilterButton(category, category, false));
    });
  }

  function preloadNeighbors(index) {
    if (visibleItems.length < 2) return;

    [-1, 1].forEach((direction) => {
      const neighborIndex = (index + direction + visibleItems.length) % visibleItems.length;
      if (neighborIndex === index) return;
      const neighbor = new Image();
      neighbor.decoding = "async";
      neighbor.src = visibleItems[neighborIndex].displayImage;
    });
  }

  function showImage(index) {
    if (visibleItems.length === 0) return;

    currentIndex = (index + visibleItems.length) % visibleItems.length;
    const photo = visibleItems[currentIndex];
    modalImage.hidden = false;
    modalFallback.hidden = true;
    modalImage.alt = photo.alt;
    modalImage.width = photo.width;
    modalImage.height = photo.height;
    modalImage.src = photo.displayImage;
    modalCaption.textContent = photo.alt;
    preloadNeighbors(currentIndex);
  }

  function openLightbox(index, trigger) {
    if (visibleItems.length === 0) return;

    lastFocusedElement = trigger;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    showImage(index);
    closeButton.focus();
  }

  function closeLightbox() {
    modal.hidden = true;
    document.body.style.overflow = "";
    modalImage.removeAttribute("src");
    if (lastFocusedElement && lastFocusedElement.isConnected) lastFocusedElement.focus();
  }

  function changeImage(direction) {
    showImage(currentIndex + direction);
  }

  function trapModalFocus(event) {
    if (event.key !== "Tab") return;
    const focusable = Array.from(modal.querySelectorAll("button:not([disabled])"));
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  modalImage.addEventListener("error", () => {
    showUnavailableImage(modalImage, modalFallback);
  });
  closeButton.addEventListener("click", closeLightbox);
  previousButton.addEventListener("click", () => changeImage(-1));
  nextButton.addEventListener("click", () => changeImage(1));
  loadMoreButton.addEventListener("click", () => {
    displayLimit = Math.min(grid.children.length + batchSize, visibleItems.length);
    renderGallery(false);
  });
  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeLightbox();
  });
  modal.addEventListener("touchstart", (event) => {
    touchStartX = event.changedTouches[0].screenX;
  }, { passive: true });
  modal.addEventListener("touchend", (event) => {
    const distance = event.changedTouches[0].screenX - touchStartX;
    if (distance < -40) changeImage(1);
    else if (distance > 40) changeImage(-1);
  }, { passive: true });

  document.addEventListener("keydown", (event) => {
    if (modal.hidden) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closeLightbox();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      changeImage(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      changeImage(1);
    } else {
      trapModalFocus(event);
    }
  });

  async function loadGallery() {
    try {
      const response = await fetch("/data/gallery.json");
      if (!response.ok) throw new Error(`Gallery request failed (${response.status})`);

      const data = await response.json();
      const sourcePhotos = data && Array.isArray(data.photos) ? data.photos : [];
      galleryItems = sourcePhotos.map(normalizePhoto).filter(Boolean);

      if (galleryItems.length !== sourcePhotos.length) {
        console.warn("Some gallery entries were skipped because their image paths were invalid.");
      }

      if (galleryItems.length === 0) {
        status.textContent = "No gallery photos are available right now.";
        return;
      }

      visibleItems = galleryItems;
      renderFilters();
      renderGallery();
    } catch (error) {
      console.error("Could not load gallery photos.", error);
      status.textContent = "The gallery could not be loaded. Please try again later.";
    }
  }

  loadGallery();
}
