


document.addEventListener('contextmenu',function(e) {
  e.preventDefault();
});


// ✅ NEW: Auto-filter from Home page links (?cat=kids → Kids filter)
(function autoFilterFromHome() {
  const params = new URLSearchParams(window.location.search);
  const cat = params.get('cat');
  
  if (!cat || !document.getElementById('galleryFilters')) return;
  
  // Find matching filter chip and click it (case-insensitive)
  const filterChip = Array.from(document.querySelectorAll('#galleryFilters [data-filter]'))
    .find(chip => chip.getAttribute('data-filter').toLowerCase() === cat.toLowerCase());
    
  if (filterChip) {
    filterChip.click(); // Triggers your existing filter logic perfectly
    // Smooth scroll to gallery top
    const galleryTop = document.getElementById('galleryTop');
    if (galleryTop) {
      galleryTop.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
})();

const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

/* Footer Year */
const yearEl = $("#year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* Burger Menu */
const burgerBtn = $("#burgerBtn");
const navMenu = $("#navMenu");

if (burgerBtn && navMenu) {
  burgerBtn.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("active");
    burgerBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
  });

  document.addEventListener("click", (e) => {
    if (!navMenu.contains(e.target) && !burgerBtn.contains(e.target)) {
      navMenu.classList.remove("active");
      burgerBtn.setAttribute("aria-expanded", "false");
    }
  });
}

/* Navbar Search → Gallery filter */
const CATEGORY_MAP = {
  "kids":"Kids",
  "hand-tufted":"Hand-tufted",
  "hand tufted":"Hand-tufted",
  "hand-knotted":"Hand-knotted",
  "hand knotted":"Hand-knotted",
  "floral":"Floral",
  "geometric":"Geometric",
  "texture":"Texture",
  "dari":"Dari",
  "jute":"Jute",
  "traditional":"Traditional",
  "custom":"Custom"
};

const navSearchForm = $("#navSearchForm");
const navSearchInput = $("#navSearchInput");

if (navSearchForm && navSearchInput) {
  navSearchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = (navSearchInput.value || "").trim().toLowerCase();
    if (!raw) return;
    const match = CATEGORY_MAP[raw] || raw.charAt(0).toUpperCase() + raw.slice(1);
    window.location.href = `Gallery.html?filter=${encodeURIComponent(match)}`;
  });
}

/* Hero Slider Autoplay (fade) */
const slider = $("#heroSlider");
if (slider) {
  const slides = $$(".hero-slide", slider);
  const dotsWrap = $("#heroDots");

  let index = 0;
  let timer = null;

  function buildDots() {
    if (!dotsWrap) return;
    dotsWrap.innerHTML = "";
    slides.forEach((_, i) => {
      const btn = document.createElement("button");
      btn.className = "hero-dot" + (i === index ? " active" : "");
      btn.setAttribute("data-i", String(i));
      btn.setAttribute("aria-label", `Go to slide ${i + 1}`);
      dotsWrap.appendChild(btn);
    });
  }

  function render() {
    slides.forEach((s, i) => s.classList.toggle("active", i === index));
    if (!dotsWrap) return;
    $$(".hero-dot", dotsWrap).forEach((d, i) => d.classList.toggle("active", i === index));
  }

  function goTo(i) {
    const count = slides.length;
    index = (i + count) % count;
    render();
  }

  function startAutoplay() {
    stopAutoplay();
    timer = setInterval(() => goTo(index + 1), 4500);
  }

  function stopAutoplay() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  if (slides.length) {
    buildDots();
    render();
    startAutoplay();
  }

  if (dotsWrap) {
    dotsWrap.addEventListener("click", (e) => {
      const btn = e.target.closest(".hero-dot");
      if (!btn) return;
      const i = parseInt(btn.getAttribute("data-i"), 10);
      if (!isNaN(i)) {
        goTo(i);
        startAutoplay();
      }
    });
  }

  slider.addEventListener("mouseenter", stopAutoplay);
  slider.addEventListener("mouseleave", startAutoplay);
}

// Gallery Js

/* ===== Gallery (remove missing-image cards, then filter/sort + counter) ===== */
(function initGalleryFinal(){
  const grid = document.querySelector("#galleryGrid");
  const filters = document.querySelector("#galleryFilters");
  const countEl = document.querySelector("#galleryCount");

  if (!grid || !filters) return;

  // Always start at 0 until we finish checking images
  if (countEl) countEl.textContent = "0 designs shown";

  const allCards = Array.from(grid.querySelectorAll(".gallery-item"));

  // 1) Remove cards with missing/broken images (async-safe)
  const checks = allCards.map(card => {
    const img = card.querySelector("img");
    const src = img ? (img.getAttribute("src") || "").trim() : "";

    if (!img || !src) {
      card.classList.add("is-removed");
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      const done = () => resolve();

      img.addEventListener("error", () => {
        card.classList.add("is-removed");
        done();
      }, { once: true });

      img.addEventListener("load", () => {
        if (!img.naturalWidth) card.classList.add("is-removed");
        done();
      }, { once: true });

      if (img.complete) {
        if (!img.naturalWidth) card.classList.add("is-removed");
        done();
      }
    });
  });

  Promise.all(checks).then(() => {
    // 2) Now work only with valid cards
    const cards = Array.from(grid.querySelectorAll(".gallery-item")).filter(c => !c.classList.contains("is-removed"));

    let activeFilter = "All";

    // ✅ FIXED: Handle BOTH ?filter= (navbar) AND ?cat= (home tiles)
    const params = new URLSearchParams(window.location.search);
    const urlFilter = params.get("filter");  // Navbar search
    const urlCat = params.get("cat");        // Home tiles 👈 NEW
    
    if (urlFilter) activeFilter = urlFilter;
    else if (urlCat) activeFilter = urlCat.charAt(0).toUpperCase() + urlCat.slice(1); // kids → Kids

    function setActiveChip(value){
      Array.from(filters.querySelectorAll(".chip")).forEach(btn => {
        btn.classList.toggle("active", btn.dataset.filter === value);
      });
    }

    function updateCount(){
      const visible = cards.filter(el =>
        !el.classList.contains("is-hidden") && !el.classList.contains("is-removed")
      ).length;
      if (countEl) countEl.textContent = `${visible} designs shown`;
    }

    function applyFilter(value){
      activeFilter = value;

      if (value === "NewToOld" || value === "OldToNew") {
        const sorted = cards.slice().sort((a, b) => {
          const da = new Date(a.dataset.date || "2000-01-01").getTime();
          const db = new Date(b.dataset.date || "2000-01-01").getTime();
          return value === "NewToOld" ? (db - da) : (da - db);
        });
        sorted.forEach(el => grid.appendChild(el));
        cards.forEach(el => el.classList.remove("is-hidden"));
        setActiveChip(value);
        updateCount();
        return;
      }

      cards.forEach(el => {
        const tags = (el.dataset.tags || "")
          .split(",")
          .map(t => t.trim().toLowerCase())
          .filter(Boolean);

        const match = value === "All" ? true : tags.includes(String(value).toLowerCase());
        el.classList.toggle("is-hidden", !match);
      });

      setActiveChip(value);
      updateCount();
    }

    filters.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      applyFilter(btn.dataset.filter);
    });

    // If URL filter doesn't match any chip, fallback to All
    const chipValues = Array.from(filters.querySelectorAll(".chip")).map(b => b.dataset.filter);
    if (!chipValues.includes(activeFilter)) activeFilter = "All";

    // Initial apply
    applyFilter(activeFilter);
    
    // ✅ NEW: Smooth scroll to top after filtering
    const galleryTop = document.getElementById('galleryTop');
    if (galleryTop && (urlFilter || urlCat)) {
      galleryTop.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
})();




// Preview Js

/* ===== Preview Page Data (edit here only) ===== */
const CARPETS = {
  // Example (you will add/edit manually)
  "Kids001": {
    designNumber: "TF-SR-1131-26",
    carpetType: "Kids-Hand Tufted",
    size: "3x3 Feet",
    material: "Indian Wool",
    colors: "8",
    usage: "Living room / Bedroom /Kids Play Room / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Kids,Hand-tufted"] // used for related items
  },

  "Kids002": {
    designNumber: "Kids002",
    carpetType: "Kids",
    size: "5x8 Feet",
    material: "Wool",
    colors: "5",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Kids,Hand-tufted"] // used for related items
  },

  "Kids003": {
    designNumber: "Kids003",
    carpetType: "Kids",
    size: "5x8 Feet",
    material: "Wool",
    colors: "7",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Kids,Hand-tufted"] // used for related items
  },

  "Kids004": {
    designNumber: "Kids004",
    carpetType: "Kids",
    size: "5x8 Feet",
    material: "Wool",
    colors: "7",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Kids,Hand-tufted"] // used for related items
  },

  "Kids005": {
    designNumber: "Kids005",
    carpetType: "Kids",
    size: "5x8 Feet",
    material: "Wool",
    colors: "3",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Kids,Hand-tufted"] // used for related items
  },

  "Kids006": {
    designNumber: "Kids006",
    carpetType: "Kids",
    size: "5x8 Feet",
    material: "Wool",
    colors: "5",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Kids,Hand-tufted"] // used for related items
  },

  "Kids007": {
    designNumber: "Kids007",
    carpetType: "Kids",
    size: "5x8 Feet",
    material: "Wool",
    colors: "5",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Kids,Hand-tufted"] // used for related items
  },

  "Kids008": {
    designNumber: "Kids008",
    carpetType: "Kids",
    size: "5x8 Feet",
    material: "Wool",
    colors: "5",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Kids,Hand-tufted"] // used for related items
  },

  "Kids009": {
    designNumber: "Kids009",
    carpetType: "Kids",
    size: "5x8 Feet",
    material: "Wool",
    colors: "5",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Kids,Hand-tufted"] // used for related items
  },

  "Kids010": {
    designNumber: "Kids010",
    carpetType: "Kids",
    size: "5x8 Feet",
    material: "Wool",
    colors: "5",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Kids,Hand-tufted"] // used for related items
  },

   "Hand-tufted001": {
    designNumber: "TF-SR-1123-26",
    carpetType: "Hand-tufted",
    size: "5x8 Feet",
    material: "Indian Wool",
    colors: "4",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Hand-tufted"] // used for related items
  },

  "Hand-tufted002": {
    designNumber: "TF-SR-1129-26",
    carpetType: "Hand-tufted",
    size: "5x8 Feet",
    material: "Indian Wool",
    colors: "5",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Hand-tufted"] // used for related items
  },

  "Hand-tufted003": {
  designNumber: "TF-SR-1118-26",
  carpetType: "Hand-tufted",
  size: "3x5 Feet",
  material: "Indian Wool",
  colors: "3",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-tufted"]
},

"Hand-tufted004": {
  designNumber: "Hand-tufted004",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-tufted"]
},

"Hand-tufted005": {
  designNumber: "Hand-tufted005",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-tufted"]
},

"Hand-tufted006": {
  designNumber: "Hand-tufted006",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-tufted"]
},

"Hand-tufted007": {
  designNumber: "Hand-tufted007",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-tufted"]
},

"Hand-tufted008": {
  designNumber: "Hand-tufted008",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-tufted"]
},

"Hand-tufted009": {
  designNumber: "Hand-tufted009",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-tufted"]
},

"Hand-tufted010": {
  designNumber: "Hand-tufted010",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-tufted"]
},

"Hand-knotted001": {
  designNumber: "Hand-tufted001",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-knotted"]
},

"Hand-knotted002": {
  designNumber: "Hand-tufted002",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-knotted"]
},

"Hand-knotted003": {
  designNumber: "Hand-knotted003",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-knotted"]
},

"Hand-knotted004": {
  designNumber: "Hand-knotted004",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-knotted"]
},

"Hand-knotted005": {
  designNumber: "Hand-knotted005",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-knotted"]
},

"Hand-knotted006": {
  designNumber: "Hand-knotted006",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-knotted"]
},

"Hand-knotted007": {
  designNumber: "Hand-knotted007",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-knotted"]
},

"Hand-knotted008": {
  designNumber: "Hand-knotted008",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-knotted"]
},

"Hand-knotted009": {
  designNumber: "Hand-knotted009",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-knotted"]
},

"Hand-knotted010": {
  designNumber: "Hand-knotted010",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Hand-knotted"]
},


  "Floral001": {
    designNumber: "TF-SR-1124-26",
    carpetType: "Floral-Hand tufted",
    size: "5x8 Feet",
    material: " Indian Wool",
    colors: "5",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Floral,Hand-tufted"] // used for related items
  },

  "Floral002": {
    designNumber: "TF-SR-1125-26",
    carpetType: "Floral-Hand tufted",
    size: "5x8 Feet",
    material: "Indian Wool",
    colors: "5",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Floral,Hand-tufted"] // used for related items
  },

  "Floral003": {
    designNumber: "TF-SR-1126-26",
    carpetType: "Floral-Hand tufted",
    size: "5x8 Feet",
    material: "Indian Wool",
    colors: "3",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Floral,Hand-tufted"] // used for related items
  },

  "Floral004": {
    designNumber: "TF-SR-1135-26",
    carpetType: "Floral-Hand Tufted",
    size: "5x8 Feet",
    material: "Indian Wool",
    colors: "8",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Floral,Hand-tufted"] // used for related items
  },

  "Floral005": {
    designNumber: "TF-SR-1119-26",
    carpetType: "Floral-Hand tufted",
    size: "5x8 Feet",
    material: "Indian Wool",
    colors: "5",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Floral,Hand-tufted"] // used for related items
  },

  "Floral006": {
    designNumber: "TF-SR-1127-26",
    carpetType: "Floral-Hand tufted",
    size: "5x8 Feet",
    material: "Indian Wool",
    colors: "4",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Floral,Hand-tufted"] // used for related items
  },

  "Floral007": {
    designNumber: "TF-SR-1128-26",
    carpetType: "Floral-Hand tufted",
    size: "5x8 Feet",
    material: "Indian Wool",
    colors: "4",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Floral,Hand-tufted"] // used for related items
  },

  "Floral008": {
    designNumber: "Floral008",
    carpetType: "Floral",
    size: "6x9 Feet",
    material: "Wool",
    colors: "9",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Floral,Hand-tufted"] // used for related items
  },

  "Floral009": {
    designNumber: "Floral009",
    carpetType: "Floral",
    size: "6x9 Feet",
    material: "Wool",
    colors: "9",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Floral,Hand-tufted"] // used for related items
  },

  "Floral010": {
    designNumber: "Floral010",
    carpetType: "Floral",
    size: "6x9 Feet",
    material: "Wool",
    colors: "9",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Floral,Hand-tufted"] // used for related items
  },

  "Geometric001": {
    designNumber: "TF-SR-1121-26",
    carpetType: "Geometric-Hand tufted",
    size: "4X6 Feet",
    material: "Indian Wool",
    colors: "5",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Geometric, Hand-tufted"] // used for related items
  },

  "Geometric002": {
    designNumber: "TF-SR-1145-26",
    carpetType: "Geometric-Hand tufted",
    size: "4X6 Feet",
    material: "Indian Wool",
    colors: "3",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["Geometric, Hand-tufted"] // used for related items
  },

  "Geometric003": {
  designNumber: "Geometric003",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Geometric, Hand-tufted"]
},

"Geometric004": {
  designNumber: "Geometric004",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Geometric, Hand-tufted"]
},

"Geometric005": {
  designNumber: "Geometric005",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Geometric, Hand-tufted"]
},

"Geometric006": {
  designNumber: "Geometric006",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Geometric, Hand-tufted"]
},

"Geometric007": {
  designNumber: "Geometric007",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Geometric, Hand-tufted"]
},

"Geometric008": {
  designNumber: "Geometric008",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Geometric, Hand-tufted"]
},

"Geometric009": {
  designNumber: "Geometric009",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Geometric, Hand-tufted"]
},

"Geometric010": {
  designNumber: "Geometric010",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Geometric, Hand-tufted"]
},

"Texture001": {
  designNumber: "TF-SR-1133-26",
  carpetType: "Texture-Hand tufted",
  size: "6x9 Feet",
  material: "Indian Wool",
  colors: "6",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Texture, Hand-tufted"]
},

"Texture002": {
  designNumber: "TF-SR-1136-26",
  carpetType: "Texture-Hand tufted",
  size: "6x9 Feet",
  material: "Indian Wool",
  colors: "6",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Texture, Hand-tufted"]
},

"Texture003": {
  designNumber: "Texture003",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Texture, Hand-tufted"]
},

"Texture004": {
  designNumber: "Texture004",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Texture, Hand-tufted"]
},

"Texture005": {
  designNumber: "Texture005",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Texture, Hand-tufted"]
},

"Texture006": {
  designNumber: "Texture006",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Texture, Hand-tufted"]
},

"Texture007": {
  designNumber: "Texture007",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Texture, Hand-tufted"]
},

"Texture008": {
  designNumber: "Texture008",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Texture, Hand-tufted"]
},

"Texture009": {
  designNumber: "Texture009",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Texture, Hand-tufted"]
},

"Texture010": {
  designNumber: "Texture010",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Texture, Hand-tufted"]
},

"Dari001": {
  designNumber: "Dari001",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Dari"]
},

"Dari002": {
  designNumber: "Dari002",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Dari"]
},

"Dari003": {
  designNumber: "Dari003",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Dari"]
},

"Dari004": {
  designNumber: "Dari004",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Dari"]
},

"Dari005": {
  designNumber: "Dari005",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Dari"]
},

"Dari006": {
  designNumber: "Dari006",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Dari"]
},

"Dari007": {
  designNumber: "Dari007",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Dari"]
},

"Dari008": {
  designNumber: "Dari008",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Dari"]
},

"Dari009": {
  designNumber: "Dari009",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Dari"]
},

"Dari010": {
  designNumber: "Dari010",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Dari"]
},

"Jute001": {
  designNumber: "Jute001",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Jute",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Jute"]
},

"Jute002": {
  designNumber: "Jute002",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Jute",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Jute"]
},

"Jute003": {
  designNumber: "Jute003",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Jute",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Jute"]
},

"Jute004": {
  designNumber: "Jute004",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Jute",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Jute"]
},

"Jute005": {
  designNumber: "Jute005",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Jute",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Jute"]
},

"Jute006": {
  designNumber: "Jute006",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Jute",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Jute"]
},

"Jute007": {
  designNumber: "Jute007",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Jute",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Jute"]
},

"Jute008": {
  designNumber: "Jute008",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Jute",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Jute"]
},

"Jute009": {
  designNumber: "Jute009",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Jute",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Jute"]
},

"Jute010": {
  designNumber: "Jute010",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Jute",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Jute"]
},

"Traditional001": {
  designNumber: "Traditional001",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Traditional"]
},

"Traditional002": {
  designNumber: "Traditional002",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Traditional"]
},

"Traditional003": {
  designNumber: "Traditional003",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Traditional"]
},

"Traditional004": {
  designNumber: "Traditional004",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Traditional"]
},

"Traditional005": {
  designNumber: "Traditional005",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Traditional"]
},

"Traditional006": {
  designNumber: "Traditional006",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Traditional"]
},

"Traditional007": {
  designNumber: "Traditional007",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Traditional"]
},

"Traditional008": {
  designNumber: "Traditional008",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Traditional"]
},

"Traditional009": {
  designNumber: "Traditional009",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Traditional"]
},

"Traditional010": {
  designNumber: "Traditional010",
  carpetType: "Floral",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Traditional"]
},

"Custom001": {
  designNumber: "Custom001",
  carpetType: "Custom",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Custom"]
},

"Custom002": {
  designNumber: "Custom002",
  carpetType: "Custom",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Custom"]
},

"Custom003": {
  designNumber: "Custom003",
  carpetType: "Custom",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Custom"]
},

"Custom004": {
  designNumber: "Custom004",
  carpetType: "Custom",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Custom"]
},

"Custom005": {
  designNumber: "Custom005",
  carpetType: "Custom",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Custom"]
},

"Custom006": {
  designNumber: "Custom006",
  carpetType: "Custom",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Custom"]
},

"Custom007": {
  designNumber: "Custom007",
  carpetType: "Custom",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Custom"]
},

"Custom008": {
  designNumber: "Custom008",
  carpetType: "Custom",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Custom"]
},

"Custom009": {
  designNumber: "Custom009",
  carpetType: "Custom",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Custom"]
},

"Custom010": {
  designNumber: "Custom010",
  carpetType: "Custom",
  size: "6x9 Feet",
  material: "Wool",
  colors: "9",
  usage: "Living room / Bedroom / Office / Decorative",
  customization: "Made-to-order / Custom size & color available",
  tags: ["Custom"]
}




   

  // Add more like:
  // "Floral001": { ... tags:["Floral"] }
};



/* ===== Preview Page Render ===== */
(function initPreview(){
  const mainImg = document.querySelector("#previewMainImg");
  const thumbsWrap = document.querySelector("#previewThumbs");
  const titleEl = document.querySelector("#previewTitle");
  const typeLineEl = document.querySelector("#previewTypeLine");

  // detail fields
  const d_design = document.querySelector("#d_design");
  const d_type = document.querySelector("#d_type");
  const d_size = document.querySelector("#d_size");
  const d_material = document.querySelector("#d_material");
  const d_colors = document.querySelector("#d_colors");
  const d_usage = document.querySelector("#d_usage");
  const d_custom = document.querySelector("#d_custom");

  const relatedGrid = document.querySelector("#relatedGrid");
  const relatedTitle = document.querySelector("#relatedTitle");
  const relatedSubtitle = document.querySelector("#relatedSubtitle");

  // Run only on Preview.html
  if (!mainImg || !thumbsWrap) return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get("id"); // [web:42]

  if (!id) {
    titleEl.textContent = "Design not found";
    typeLineEl.textContent = "No ID provided.";
    return;
  }

  // Default object if not added in CARPETS yet (so page still works)
  const data = CARPETS[id] || {
    designNumber: id,
    carpetType: "—",
    size: "—",
    material: "—",
    colors: "—",
    usage: "Living room / Bedroom / Office / Decorative",
    customization: "Made-to-order / Custom size & color available",
    tags: ["All"]
  };

  // Build 5 image paths from your rule
  const imgPaths = Array.from({ length: 5 }, (_, i) =>
    `Assets/Carpet Images/${id}/${i + 1}.png`
  );

  // Set titles
  titleEl.textContent = data.designNumber || id;
  typeLineEl.textContent = data.carpetType ? `Category: ${data.carpetType}` : "";

  // Fill detail fields
  d_design.textContent = data.designNumber || id;
  d_type.textContent = data.carpetType || "—";
  d_size.textContent = data.size || "—";
  d_material.textContent = data.material || "—";
  d_colors.textContent = data.colors || "—";
  d_usage.textContent = data.usage || "—";
  d_custom.textContent = data.customization || "—";

  // Main image
  mainImg.src = imgPaths[0];
  mainImg.alt = id;

  // Thumbnails (click to change main image) [web:265]
  thumbsWrap.innerHTML = "";
  imgPaths.forEach((src, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "thumb-btn" + (idx === 0 ? " active" : "");
    btn.innerHTML = `<img src="${src}" alt="${id} view ${idx + 1}" loading="lazy" />`;

    btn.addEventListener("click", () => {
      mainImg.src = src;
      Array.from(thumbsWrap.querySelectorAll(".thumb-btn")).forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
    });

    // If an image is missing, hide that thumbnail button (clean UI)
    const thumbImg = btn.querySelector("img");
    thumbImg.addEventListener("error", () => btn.remove(), { once: true });

    thumbsWrap.appendChild(btn);
  });

  // Related items: same first tag/category
  const primaryTag = (data.tags && data.tags[0]) ? data.tags[0] : "All";
  if (relatedTitle) relatedTitle.textContent = `More in ${primaryTag}`;

  if (relatedSubtitle) {
    relatedSubtitle.textContent = "Similar carpets from the same category.";
  }

  if (relatedGrid) {
    const related = Object.keys(CARPETS)
      .filter(key => key !== id)
      .filter(key => (CARPETS[key].tags || []).map(t => t.toLowerCase()).includes(primaryTag.toLowerCase()))
      .slice(0, 8);

    relatedGrid.innerHTML = "";

    if (related.length === 0) {
      relatedGrid.innerHTML = `<p class="muted">More designs will appear here once you add more carpets in this category.</p>`;
      return;
    }

    related.forEach(rid => {
      const tile = document.createElement("a");
      tile.className = "tile";
      tile.href = `Preview.html?id=${encodeURIComponent(rid)}`;
      tile.innerHTML = `
        <div class="tile-media">
          <img src="Assets/Carpet Images/${rid}/1.png" alt="${rid}" loading="lazy" />
        </div>
        <div class="tile-title">${rid}</div>
      `;

      // If related image missing, remove the tile
      const tileImg = tile.querySelector("img");
      tileImg.addEventListener("error", () => tile.remove(), { once: true });

      relatedGrid.appendChild(tile);
    });
  }
})();
