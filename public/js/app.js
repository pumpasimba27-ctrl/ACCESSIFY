/**
 * ACCESSIFY — STOREFRONT APPLICATION ENGINE
 * REAL-TIME SYNCHRONIZED CATALOGUE & WHATSAPP ORDERING SYSTEM
 * DUAL SHOPPING DEPARTMENTS: ACCESSORIES // CLOTHING
 * BRAND: ACCESSIFY (WA: +91 7012400815)
 */

(function () {
  'use strict';

  // Constants
  const WHATSAPP_NUMBER = '917012400815';
  const API_BASE = '/api';

  // Global State
  let allProducts = [];
  let bestSellingProducts = [];
  let allCategories = [];
  let currentSection = 'accessories';
  let currentCategory = 'all';
  let currentSort = 'default';
  let currentSearchQuery = '';
  let activeProduct = null;
  let activeVariant = '';
  let currentDbVersion = null;
  let sseSource = null;
  let originalAccessoriesVaultHtml = '';

  // Cart State (Persisted in localStorage)
  let cart = [];
  try {
    const saved = localStorage.getItem('accessify_cart_v1');
    if (saved) cart = JSON.parse(saved);
    if (!Array.isArray(cart)) cart = [];
  } catch (_) {
    cart = [];
  }

  // Payment configuration cache
  let paymentConfig = {
    upiId: 'renjudinob@okaxis',
    upiName: 'ACCESSIFY',
    whatsappNumber: '917012400815',
    deliveryCharge: 99,
    qrImage: '/assets/images/accessify-upi-payment-qr.png'
  };

  // Selected screenshot file for checkout
  let checkoutScreenshotFile = null;
  let isSubmittingOrder = false;

  // Touch device detection (touchscreens never have hover states)
  const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(hover: none)').matches);

  // -------------------------------------------------------------
  // HIGH-PERFORMANCE CLIENT-SIDE CACHE ENGINE (STALE-WHILE-REVALIDATE)
  // -------------------------------------------------------------
  const FastCache = {
    get(key) {
      try {
        const raw = localStorage.getItem('accessify_c_' + key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.data) return null;
        return parsed;
      } catch (_) { return null; }
    },
    set(key, data, version) {
      try {
        localStorage.setItem('accessify_c_' + key, JSON.stringify({
          data,
          version: version || null,
          time: Date.now()
        }));
      } catch (_) { }
    },
    clear(key) {
      try {
        if (key) {
          localStorage.removeItem('accessify_c_' + key);
        } else {
          for (let i = localStorage.length - 1; i >= 0; i--) {
            const k = localStorage.key(i);
            if (k && k.startsWith('accessify_c_')) {
              localStorage.removeItem(k);
            }
          }
        }
      } catch (_) { }
    }
  };

  // DOM Elements Cache
  const el = {
    // Department Switcher Tabs
    headerDeptTabs: document.getElementById('header-dept-tabs'),
    mobileDeptTabs: document.getElementById('mobile-dept-tabs'),
    headerNav: document.getElementById('header-nav'),

    // Catalog & Vault Headers
    catalogSectionTitle: document.getElementById('catalog-section-title'),
    catalogSectionLabel: document.getElementById('catalog-section-label'),
    categoriesSection: document.getElementById('categories'),
    categoriesSectionTitle: document.getElementById('categories-section-title'),
    categoriesSectionLabel: document.getElementById('categories-section-label'),
    categoriesVaultGrid: document.getElementById('categories-vault-grid'),

    // Best Selling Products Section
    bestSellingSection: document.getElementById('best-selling-section'),
    bestSellingTrack: document.getElementById('best-selling-track'),
    bestSellingSliderWrap: document.getElementById('best-selling-slider-wrap'),

    // Products Grid & Filters
    collectionsSectionsWrap: document.getElementById('collections-sections-wrap'),
    catalogBackAllBtn: document.getElementById('catalog-back-all-btn'),
    productsGrid: document.getElementById('products-grid'),
    catalogCount: document.getElementById('catalog-count'),
    categoryPills: document.getElementById('homepage-category-pills') || document.getElementById('category-pills'),
    homepageCategoryNav: document.getElementById('homepage-category-nav'),
    homepageCategoryPills: document.getElementById('homepage-category-pills'),
    sortSelect: document.getElementById('sort-select'),
    heroExploreBtn: document.getElementById('hero-explore-btn'),
    heroWhatsappBtn: document.getElementById('hero-whatsapp-btn'),

    // Search Modal
    searchBtn: document.getElementById('search-btn'),
    searchModal: document.getElementById('search-modal'),
    searchCloseBtn: document.getElementById('search-close-btn'),
    searchInput: document.getElementById('search-input'),
    searchResults: document.getElementById('search-results'),
    searchResultCount: document.getElementById('search-result-count'),

    // Mobile Navigation Drawer
    menuToggle: document.getElementById('menu-toggle'),
    mobileNavDrawer: document.getElementById('mobile-nav-drawer'),
    mobileNavClose: document.getElementById('mobile-nav-close'),
    mobileNavLinks: document.getElementById('mobile-nav-links'),

    // PDP Modal
    pdpModal: document.getElementById('pdp-modal'),
    pdpCloseBtn: document.getElementById('pdp-close-btn'),
    pdpCategory: document.getElementById('pdp-category'),
    pdpTitle: document.getElementById('pdp-title'),
    pdpPrice: document.getElementById('pdp-price'),
    pdpMrp: document.getElementById('pdp-mrp'),
    pdpDiscount: document.getElementById('pdp-discount'),
    pdpStock: document.getElementById('pdp-stock'),
    pdpDesc: document.getElementById('pdp-desc'),
    pdpMainImg: document.getElementById('pdp-main-img'),
    pdpThumbs: document.getElementById('pdp-thumbs'),
    pdpVariantsBox: document.getElementById('pdp-variants-box'),
    pdpVariantsList: document.getElementById('pdp-variants-list'),
    pdpWhatsappBtn: document.getElementById('pdp-whatsapp-btn'),
    pdpAddCartBtn: document.getElementById('pdp-add-cart-btn'),
    pdpBuyNowBtn: document.getElementById('pdp-buy-now-btn'),
    pdpShareBtn: document.getElementById('pdp-share-btn'),
    pdpRelatedGrid: document.getElementById('pdp-related-grid'),

    // Sticky Mobile Bar
    stickyOrderBar: document.getElementById('sticky-mobile-order-bar'),
    stickyTitle: document.getElementById('sticky-title'),
    stickyPrice: document.getElementById('sticky-price'),
    stickyWhatsappBtn: document.getElementById('sticky-whatsapp-btn'),
    stickyAddCartBtn: document.getElementById('sticky-add-cart-btn'),
    stickyBuyNowBtn: document.getElementById('sticky-buy-now-btn'),

    // Cart Drawer Elements
    headerCartBtn: document.getElementById('header-cart-btn'),
    cartBadgeCount: document.getElementById('cart-badge-count'),
    cartDrawerOverlay: document.getElementById('cart-drawer-overlay'),
    cartDrawer: document.getElementById('cart-drawer'),
    cartDrawerClose: document.getElementById('cart-drawer-close'),
    cartHeaderCount: document.getElementById('cart-header-count'),
    cartItemsList: document.getElementById('cart-items-list'),
    cartSubtotalVal: document.getElementById('cart-subtotal-val'),
    cartTotalVal: document.getElementById('cart-total-val'),
    cartCheckoutBtn: document.getElementById('cart-checkout-btn'),

    // Checkout Modal Elements
    checkoutModalBackdrop: document.getElementById('checkout-modal-backdrop'),
    checkoutModal: document.getElementById('checkout-modal'),
    checkoutModalClose: document.getElementById('checkout-modal-close'),
    checkoutOrderForm: document.getElementById('checkout-order-form'),
    checkoutItemsSummary: document.getElementById('checkout-items-summary'),
    checkoutPayableAmount: document.getElementById('checkout-payable-amount'),
    checkoutUpiQrImg: document.getElementById('checkout-upi-qr-img'),
    checkoutUpiIdText: document.getElementById('checkout-upi-id-text'),
    checkoutUpiIntentBtn: document.getElementById('checkout-upi-intent-btn'),
    btnCopyAmount: document.getElementById('btn-copy-amount'),
    btnCopyUpiId: document.getElementById('btn-copy-upi-id'),
    screenshotDropzone: document.getElementById('screenshot-upload-dropzone'),
    screenshotFileInput: document.getElementById('screenshot-file-input'),
    screenshotPreviewCard: document.getElementById('screenshot-preview-card'),
    screenshotPreviewImg: document.getElementById('screenshot-preview-img'),
    screenshotPreviewName: document.getElementById('screenshot-preview-name'),
    btnReplaceScreenshot: document.getElementById('btn-replace-screenshot'),
    btnRemoveScreenshot: document.getElementById('btn-remove-screenshot'),
    btnPlaceOrder: document.getElementById('btn-place-order'),
    btnPlaceOrderText: document.getElementById('btn-place-order-text'),
    btnPlaceOrderSpinner: document.getElementById('btn-place-order-spinner'),
    checkoutErrorBox: document.getElementById('checkout-error-box'),

    // Order Success Modal Elements
    orderSuccessBackdrop: document.getElementById('order-success-modal-backdrop'),
    successOrderId: document.getElementById('success-order-id'),
    successCustName: document.getElementById('success-cust-name'),
    successCustPhone: document.getElementById('success-cust-phone'),
    successCustAddress: document.getElementById('success-cust-address'),
    successProductsContainer: document.getElementById('success-products-container'),
    successSubtotal: document.getElementById('success-subtotal'),
    successDelivery: document.getElementById('success-delivery'),
    successOrderTotal: document.getElementById('success-order-total'),
    successScreenshotThumb: document.getElementById('success-screenshot-thumb'),
    successDownloadScreenshotBtn: document.getElementById('success-download-screenshot-btn'),
    successWhatsappBtn: document.getElementById('success-whatsapp-btn'),
    successContinueBtn: document.getElementById('success-continue-btn'),

    // Lightbox Modal Elements
    lightboxModal: document.getElementById('lightbox-modal'),
    lightboxClose: document.getElementById('lightbox-close'),
    lightboxImg: document.getElementById('lightbox-img'),

    // Toast Container
    toastContainer: document.getElementById('toast-container')
  };

  // -------------------------------------------------------------
  // WHATSAPP ORDERING UTILITY — STRICT REQUIREMENT
  // -------------------------------------------------------------
  function generateWhatsAppLink(product, chosenVariant) {
    if (!product) {
      const defaultMsg = currentSection === 'clothing'
        ? `Hello ACCESSIFY! I'm interested in the upcoming CLOTHING streetwear collection.`
        : `Hello ACCESSIFY! I'm interested in browsing your ACCESSORIES collection.`;
      return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(defaultMsg)}`;
    }

    const baseUrl = window.location.origin;
    const productUrl = `${baseUrl}/?product=${encodeURIComponent(product.slug || product.id)}`;

    let variantText = '';
    if (chosenVariant) {
      variantText = `\nOption / Variant: ${chosenVariant}`;
    }

    const priceText = `₹${Number(product.price).toLocaleString('en-IN')}`;

    const message =
      `Hello ACCESSIFY! I'm interested in ordering this piece from the ${((product.section || currentSection) || 'accessories').toUpperCase()} collection.

Product: ${product.name}${variantText}
Price: ${priceText}
Product Link: ${productUrl}

Please provide more details about availability and ordering.`;

    const encoded = encodeURIComponent(message);
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encoded}`;
  }

  function openWhatsApp(product, chosenVariant) {
    const url = generateWhatsAppLink(product, chosenVariant);

    // Compatible with Android, iPhone Safari, Chrome, and Instagram in-app browser
    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    if (isMobile) {
      window.location.href = url;
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  // -------------------------------------------------------------
  // DEPARTMENT SWITCHING & ROUTING
  // -------------------------------------------------------------
  async function switchSection(section, opts = {}) {
    const { isPopstate = false, initialCategory = 'all' } = typeof opts === 'boolean' ? { isPopstate: opts } : opts;
    const target = (section === 'clothing') ? 'clothing' : 'accessories';
    currentSection = target;
    sessionStorage.setItem('accessify_active_section', target);

    // Update Tab Classes in Header & Mobile Nav
    document.querySelectorAll('.header-dept-tab, .mobile-dept-tab').forEach(tab => {
      const isSelected = tab.getAttribute('data-dept') === target;
      tab.classList.toggle('active', isSelected);
      tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });

    currentCategory = isPopstate ? currentCategory : (initialCategory || 'all');

    // Update Catalog Section Headers
    if (el.catalogSectionTitle) {
      el.catalogSectionTitle.textContent = target === 'clothing' ? 'CLOTHING ARCHIVE' : 'ALL COLLECTIONS';
    }
    if (el.catalogSectionLabel) {
      el.catalogSectionLabel.textContent = target === 'clothing' ? 'STREETWEAR APPAREL DEPARTMENT' : '316L SURGICAL STEEL ARCHIVE';
    }

    // Update URL query state cleanly without full reload
    try {
      const url = new URL(window.location);
      url.searchParams.set('section', target);
      if (currentCategory === 'all') {
        url.searchParams.delete('category');
      } else {
        url.searchParams.set('category', currentCategory);
      }
      window.history.replaceState({ section: target, category: currentCategory }, '', url);
    } catch (_) { }

    // Reload active categories & products for this department in parallel
    await Promise.all([
      fetchCategories(),
      fetchProducts()
    ]);
  }

  // -------------------------------------------------------------
  // DATA FETCHING & RENDERING
  // -------------------------------------------------------------
  async function fetchCategories() {
    try {
      const cacheKey = `cats_${currentSection}`;
      const cached = FastCache.get(cacheKey);
      const headers = {};
      if (cached && cached.version) {
        headers['If-None-Match'] = `W/"cat-${cached.version}-${currentSection || 'all'}"`;
      }

      const res = await fetch(`${API_BASE}/categories?section=${encodeURIComponent(currentSection)}`, { headers });
      if (res.status === 304 && cached && cached.data) {
        allCategories = cached.data;
        renderHeaderNav();
        renderCategoryPills();
        renderMobileCategories();
        handleVaultCategories();
        if (allProducts.length > 0 && currentCategory === 'all' && !currentSearchQuery) {
          renderProductsGrid(allProducts);
        }
        return;
      }

      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        allCategories = json.data;
        FastCache.set(cacheKey, allCategories, json.dbVersion);
        renderHeaderNav();
        renderCategoryPills();
        renderMobileCategories();
        handleVaultCategories();
        if (allProducts.length > 0 && currentCategory === 'all' && !currentSearchQuery) {
          renderProductsGrid(allProducts);
        }
      }
    } catch (err) {
      console.error('Error loading categories:', err);
    }
  }

  function renderHeaderNav() {
    if (!el.headerNav) return;

    let html = `
      <a href="#catalog" class="nav-link ${currentCategory === 'all' ? 'active' : ''}" data-cat="all">
        ALL ${currentSection.toUpperCase()}
      </a>
    `;

    const topCats = allCategories.slice(0, 5);
    topCats.forEach(cat => {
      const isActive = currentCategory === cat.id ? 'active' : '';
      html += `
        <a href="#catalog" class="nav-link ${isActive}" data-cat="${escapeHtml(cat.id)}">
          ${escapeHtml(cat.name.toUpperCase())}
        </a>
      `;
    });

    el.headerNav.innerHTML = html;

    el.headerNav.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const cat = link.getAttribute('data-cat');
        setCategory(cat);
        scrollToCatalog();
      });
    });
  }

  function handleVaultCategories() {
    if (!el.categoriesSection) return;

    if (currentSection === 'clothing') {
      if (allCategories.length === 0) {
        // Hide categories showcase when clothing has no categories yet
        el.categoriesSection.style.display = 'none';
      } else {
        el.categoriesSection.style.display = 'block';
        if (el.categoriesSectionTitle) {
          el.categoriesSectionTitle.textContent = 'THE CLOTHING ARCHIVE';
        }
        if (el.categoriesVaultGrid) {
          let html = '';
          allCategories.forEach(cat => {
            const img = cat.image || '/assets/images/category-gothic.jpg';
            html += `
              <a href="#catalog" class="category-card" data-vault-cat="${escapeHtml(cat.id)}">
                <img src="${escapeHtml(img)}" alt="${escapeHtml(cat.name)}" class="category-card-img" loading="lazy">
                <div class="category-card-gradient"></div>
                <div class="category-card-info">
                  <div class="category-card-count">${cat.count || 0} PIECES</div>
                  <div class="category-card-name">
                    <span>${escapeHtml(cat.name.toUpperCase())}</span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </div>
                </div>
              </a>
            `;
          });
          el.categoriesVaultGrid.innerHTML = html;
          el.categoriesVaultGrid.querySelectorAll('[data-vault-cat]').forEach(card => {
            card.addEventListener('click', (e) => {
              e.preventDefault();
              const cid = card.getAttribute('data-vault-cat');
              setCategory(cid);
            });
          });
        }
      }
    } else {
      // ACCESSORIES section
      el.categoriesSection.style.display = 'block';
      if (el.categoriesSectionTitle) {
        el.categoriesSectionTitle.textContent = 'THE ACCESSIFY VAULT';
      }
      if (originalAccessoriesVaultHtml && el.categoriesVaultGrid && el.categoriesVaultGrid.innerHTML !== originalAccessoriesVaultHtml) {
        el.categoriesVaultGrid.innerHTML = originalAccessoriesVaultHtml;
      }
      updateVaultCategoryCounts();
    }

    if (typeof updateVaultArrowsFn === 'function') {
      setTimeout(updateVaultArrowsFn, 100);
    }
  }

  function updateVaultCategoryCounts() {
    allCategories.forEach(cat => {
      const elCount = document.querySelector(`[data-vault-cat="${cat.id}"]`);
      if (elCount) {
        elCount.textContent = `${cat.count || 0} PIECES`;
      }
    });
  }

  const FALLBACK_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 533' fill='%23050505'%3E%3Crect width='400' height='533' fill='%23050505'/%3E%3Ctext x='50%25' y='50%25' fill='%23555' font-family='sans-serif' font-size='13' letter-spacing='2' text-anchor='middle' dominant-baseline='middle'%3EACCESSIFY%3C/text%3E%3C/svg%3E";

  async function fetchProducts(silent = false) {
    try {
      const cacheKey = `prod_${currentSection}_${currentCategory}_${currentSort}_${currentSearchQuery}`;
      const cached = FastCache.get(cacheKey);

      const params = new URLSearchParams();
      params.append('section', currentSection);
      if (currentCategory && currentCategory !== 'all') {
        params.append('category', currentCategory);
      }
      if (currentSort && currentSort !== 'default') {
        params.append('sort', currentSort);
      }
      if (currentSearchQuery) {
        params.append('search', currentSearchQuery);
      }

      const headers = {};
      if (cached && cached.version) {
        const querySignature = `${currentSection || 'all'}-${currentCategory || 'all'}-${currentSort || 'default'}-${currentSearchQuery || ''}-default-all-0`;
        headers['If-None-Match'] = `W/"prod-${cached.version}-${querySignature}"`;
      }

      const res = await fetch(`${API_BASE}/products?${params.toString()}`, { headers });

      // 304 Not Modified: Cache is up to date!
      if (res.status === 304 && cached && cached.data) {
        allProducts = cached.data;
        currentDbVersion = cached.version;
        renderProductsGrid(allProducts);
        return;
      }

      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        const prevVersion = currentDbVersion;
        allProducts = json.data;
        currentDbVersion = json.dbVersion;

        // Persist to FastCache
        FastCache.set(cacheKey, allProducts, currentDbVersion);

        // Render products grid immediately
        renderProductsGrid(allProducts);

        // Keep open search modal results in sync with live catalogue updates
        if (el.searchModal && el.searchModal.classList.contains('open') && el.searchInput && el.searchInput.value.trim()) {
          if (typeof renderSearchResults === 'function') {
            renderSearchResults(el.searchInput.value);
          }
        }

        if (silent && prevVersion !== null && String(prevVersion) !== String(json.dbVersion)) {
          showToast('Live catalogue synchronized');
        }

        // If PDP is currently open, refresh active product details
        if (activeProduct) {
          const refreshed = allProducts.find(p => p.id === activeProduct.id);
          if (refreshed) {
            renderPdpContent(refreshed);
          } else {
            closePdpModal();
          }
        }
      }
    } catch (err) {
      console.error('Error loading products:', err);
    }
  }

  // -------------------------------------------------------------
  // BEST SELLING PRODUCTS (SLIDER ENGINE)
  // -------------------------------------------------------------
  async function fetchBestSellingProducts() {
    if (!el.bestSellingTrack) return;
    try {
      const cacheKey = 'best_selling';
      const cached = FastCache.get(cacheKey);
      const headers = {};
      if (cached && cached.version) {
        headers['If-None-Match'] = `W/"bs-${cached.version}"`;
      }

      const res = await fetch(`${API_BASE}/best-selling`, { headers });

      if (res.status === 304 && cached && cached.data) {
        bestSellingProducts = cached.data;
        if (el.bestSellingTrack.querySelector('.skeleton-card')) {
          renderBestSellingSlider(bestSellingProducts);
        }
        if (el.bestSellingSection) el.bestSellingSection.style.display = 'block';
        return;
      }

      const json = await res.json();
      if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
        bestSellingProducts = json.data;
        FastCache.set(cacheKey, bestSellingProducts, json.dbVersion);
        renderBestSellingSlider(bestSellingProducts);
        if (el.bestSellingSection) el.bestSellingSection.style.display = 'block';
      } else {
        if (el.bestSellingSection) el.bestSellingSection.style.display = 'none';
      }
    } catch (err) {
      console.warn('Failed to fetch best selling products:', err);
    }
  }

  let bestSellingActiveIndex = 0;
  let bestSellingFloatIndex = 0;
  let bestSellingTargetFloat = 0;
  let bestSellingVelocity = 0;
  let bestSellingAnimRaf = null;
  let bestSellingAnimLastTime = 0;
  let bestSellingSuppressClickUntil = 0;
  let bestSellingCarouselInitialized = false;
  let bestSellingResizeRaf = null;
  let bestSellingMetrics = {
    wrapWidth: 390,
    cardWidth: 250,
    cardHeight: 410,
    peekPx: 78,
    stepPx: 155
  };

  function measureBestSellingMetrics() {
    if (!el.bestSellingSliderWrap || !el.bestSellingTrack) return;
    const cards = el.bestSellingTrack.querySelectorAll('.product-card');
    if (cards.length === 0) return;

    const activeCard = el.bestSellingTrack.querySelector('.product-card.is-active') || cards[0];
    const wrapWidth = el.bestSellingSliderWrap.clientWidth || window.innerWidth || 390;
    const cardWidth = activeCard.offsetWidth || (wrapWidth <= 768 ? 250 : 272);
    const cardHeight = activeCard.offsetHeight || Math.round(cardWidth * 1.333 + 96);

    const isMobile = wrapWidth <= 768;
    const sideScale = 0.84;
    const edgeMargin = isMobile ? Math.max(10, Math.round(wrapWidth * 0.032)) : 32;
    const maxPeekForEdges = Math.max(
      cardWidth * 0.30,
      (wrapWidth / 2 - edgeMargin) - (cardWidth * sideScale) / 2
    );
    const peekPx = isMobile
      ? Math.min(cardWidth * 0.48, maxPeekForEdges)
      : Math.min(cardWidth * 0.62, maxPeekForEdges);
    const stepPx = Math.max(115, cardWidth * 0.62);

    bestSellingMetrics = { wrapWidth, cardWidth, cardHeight, peekPx, stepPx };

    if (cardHeight > 0) {
      el.bestSellingSliderWrap.style.height = `${cardHeight + 36}px`;
    }
  }

  function renderBestSellingFrame(floatIdx = bestSellingFloatIndex) {
    if (!el.bestSellingTrack) return;
    const cards = Array.from(el.bestSellingTrack.querySelectorAll('.product-card'));
    const n = cards.length;
    if (n === 0) return;

    const prevBtn = document.getElementById('best-selling-prev');
    const nextBtn = document.getElementById('best-selling-next');
    if (prevBtn) prevBtn.style.display = n > 1 ? '' : 'none';
    if (nextBtn) nextBtn.style.display = n > 1 ? '' : 'none';

    const { peekPx } = bestSellingMetrics;
    const sideScale = 0.84;

    cards.forEach((card, i) => {
      let d = 0;
      if (n > 1) {
        d = ((i - floatIdx) % n + n) % n;
        if (d > n / 2) d -= n;
      }

      const absD = Math.abs(d);
      const xPx = absD <= 1
        ? d * peekPx
        : Math.sign(d) * (peekPx + (absD - 1) * peekPx * 0.42);
      const scale = absD <= 1
        ? (1 - (1 - sideScale) * absD)
        : Math.max(0.70, sideScale - 0.14 * (absD - 1));
      const cardOpacity = absD <= 1.25
        ? 1
        : Math.max(0, 1 - (absD - 1.25) / 0.55);
      const dimOpacity = absD <= 1
        ? (0.44 * absD)
        : Math.min(0.72, 0.44 + 0.28 * (absD - 1));
      const zIndex = Math.max(1, Math.round(30 - absD * 10));
      const isVisible = absD <= 1.85;

      card.style.transform = `translate3d(calc(-50% + ${xPx.toFixed(2)}px), -50%, 0) scale(${scale.toFixed(4)})`;
      card.style.opacity = cardOpacity.toFixed(3);
      card.style.zIndex = String(zIndex);
      card.style.visibility = isVisible ? 'visible' : 'hidden';
      card.style.pointerEvents = absD <= 1.25 ? 'auto' : 'none';

      const dimEl = card.querySelector('.bs-card-dim');
      if (dimEl) {
        dimEl.style.opacity = dimOpacity.toFixed(3);
      }

      card.classList.toggle('is-active', absD < 0.35);
      card.classList.toggle('is-prev', d <= -0.35 && d > -1.5);
      card.classList.toggle('is-next', d >= 0.35 && d < 1.5);
    });
  }

  function stopBestSellingSpring() {
    if (bestSellingAnimRaf) {
      cancelAnimationFrame(bestSellingAnimRaf);
      bestSellingAnimRaf = null;
    }
    bestSellingVelocity = 0;
  }

  function stepBestSellingSpring(now) {
    const dt = Math.min(0.032, Math.max(0.001, (now - bestSellingAnimLastTime) / 1000));
    bestSellingAnimLastTime = now;

    // Critically-damped smooth spring (zero overshoot, fluid deceleration)
    const stiffness = 220;
    const damping = 29;
    const displacement = bestSellingFloatIndex - bestSellingTargetFloat;
    const accel = -stiffness * displacement - damping * bestSellingVelocity;

    bestSellingVelocity += accel * dt;
    bestSellingFloatIndex += bestSellingVelocity * dt;

    if (
      Math.abs(bestSellingTargetFloat - bestSellingFloatIndex) < 0.0008 &&
      Math.abs(bestSellingVelocity) < 0.004
    ) {
      bestSellingFloatIndex = bestSellingTargetFloat;
      bestSellingVelocity = 0;
      bestSellingAnimRaf = null;
      renderBestSellingFrame(bestSellingFloatIndex);
      return;
    }

    renderBestSellingFrame(bestSellingFloatIndex);
    bestSellingAnimRaf = requestAnimationFrame(stepBestSellingSpring);
  }

  function animateBestSellingTo(targetFloat, { immediate = false, initialVelocity = 0 } = {}) {
    if (!el.bestSellingTrack) return;
    const cards = el.bestSellingTrack.querySelectorAll('.product-card');
    const n = cards.length;
    if (n === 0) return;

    bestSellingTargetFloat = targetFloat;
    bestSellingActiveIndex = ((Math.round(targetFloat) % n) + n) % n;

    if (immediate) {
      stopBestSellingSpring();
      bestSellingFloatIndex = targetFloat;
      renderBestSellingFrame(bestSellingFloatIndex);
      return;
    }

    bestSellingVelocity = Math.max(-4.5, Math.min(4.5, initialVelocity));
    if (!bestSellingAnimRaf) {
      bestSellingAnimLastTime = performance.now();
      bestSellingAnimRaf = requestAnimationFrame(stepBestSellingSpring);
    }
  }

  function goToBestSelling(targetIndex, { immediate = false, initialVelocity = 0 } = {}) {
    if (!el.bestSellingTrack) return;
    const cards = el.bestSellingTrack.querySelectorAll('.product-card');
    const n = cards.length;
    if (n === 0) return;

    if (immediate) {
      const normalized = ((targetIndex % n) + n) % n;
      animateBestSellingTo(normalized, { immediate: true });
      return;
    }

    // Choose shortest wrapped step from current float position for continuous motion
    const currentRounded = Math.round(bestSellingFloatIndex);
    const currentMod = ((currentRounded % n) + n) % n;
    const targetMod = ((targetIndex % n) + n) % n;
    let delta = targetMod - currentMod;
    if (delta > n / 2) delta -= n;
    if (delta < -n / 2) delta += n;

    animateBestSellingTo(currentRounded + delta, { immediate: false, initialVelocity });
  }

  function initBestSellingCarousel() {
    if (bestSellingCarouselInitialized || !el.bestSellingSliderWrap || !el.bestSellingTrack) return;
    bestSellingCarouselInitialized = true;

    const wrap = el.bestSellingSliderWrap;
    const prevBtn = document.getElementById('best-selling-prev');
    const nextBtn = document.getElementById('best-selling-next');

    prevBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      animateBestSellingTo(Math.round(bestSellingTargetFloat) - 1);
    });

    nextBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      animateBestSellingTo(Math.round(bestSellingTargetFloat) + 1);
    });

    // Click delegation: side peeking cards glide to center; active center card opens PDP
    el.bestSellingTrack.addEventListener('click', (e) => {
      const card = e.target.closest('.product-card');
      if (!card) return;
      e.preventDefault();

      if (Date.now() < bestSellingSuppressClickUntil) return;

      const cards = Array.from(el.bestSellingTrack.querySelectorAll('.product-card'));
      const clickedIdx = cards.indexOf(card);
      if (clickedIdx === -1) return;

      const n = cards.length;
      if (n > 1 && clickedIdx !== bestSellingActiveIndex) {
        goToBestSelling(clickedIdx);
        return;
      }

      const id = card.getAttribute('data-id');
      const prod = allProducts.find(p => String(p.id) === String(id)) ||
        bestSellingProducts.find(p => String(p.id) === String(id));
      if (prod) {
        openPdpModal(prod);
      }
    }, { passive: false });

    // Mobile Touch Swipe with Vertical-Scroll Protection, Live Finger Tracking & Momentum
    let touchActive = false;
    let startX = 0;
    let startY = 0;
    let dragStartFloat = 0;
    let currentDx = 0;
    let gestureLocked = null; // 'horizontal' | 'vertical' | null
    let touchSamples = [];
    let dragRaf = null;

    function pushTouchSample(x, t) {
      touchSamples.push({ x, t });
      if (touchSamples.length > 6) touchSamples.shift();
    }

    function computeReleaseVelocityPxPerMs() {
      const now = performance.now();
      const recent = touchSamples.filter(s => now - s.t <= 95);
      if (recent.length < 2) return 0;
      const first = recent[0];
      const last = recent[recent.length - 1];
      const dt = Math.max(8, last.t - first.t);
      return (last.x - first.x) / dt;
    }

    wrap.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      const cards = el.bestSellingTrack.querySelectorAll('.product-card');
      if (cards.length <= 1) return;

      // Catch the carousel seamlessly at its exact current glide position
      stopBestSellingSpring();
      measureBestSellingMetrics();

      touchActive = true;
      gestureLocked = null;
      currentDx = 0;
      dragStartFloat = bestSellingFloatIndex;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      touchSamples = [{ x: startX, t: performance.now() }];
    }, { passive: true });

    wrap.addEventListener('touchmove', (e) => {
      if (!touchActive || e.touches.length !== 1) return;

      const x = e.touches[0].clientX;
      const y = e.touches[0].clientY;
      const dx = x - startX;
      const dy = y - startY;

      if (!gestureLocked) {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        if (Math.abs(dy) > Math.abs(dx) * 1.1) {
          gestureLocked = 'vertical';
          touchActive = false;
          return;
        }
        gestureLocked = 'horizontal';
      }

      if (gestureLocked !== 'horizontal') return;
      if (e.cancelable) e.preventDefault();

      currentDx = dx;
      pushTouchSample(x, performance.now());

      if (!dragRaf) {
        dragRaf = requestAnimationFrame(() => {
          dragRaf = null;
          if (!touchActive) return;
          const dragDelta = Math.max(-1.25, Math.min(1.25, currentDx / bestSellingMetrics.stepPx));
          bestSellingFloatIndex = dragStartFloat - dragDelta;
          renderBestSellingFrame(bestSellingFloatIndex);
        });
      }
    }, { passive: false });

    function finishTouch() {
      if (!touchActive) return;
      touchActive = false;
      if (dragRaf) {
        cancelAnimationFrame(dragRaf);
        dragRaf = null;
      }

      if (gestureLocked === 'horizontal') {
        const vx = computeReleaseVelocityPxPerMs();
        const stepPx = bestSellingMetrics.stepPx;
        const threshold = Math.min(38, stepPx * 0.22);
        const baseIndex = Math.round(dragStartFloat);

        let targetFloat = Math.round(bestSellingFloatIndex);
        if (currentDx < -threshold || vx < -0.24) {
          targetFloat = baseIndex + 1;
        } else if (currentDx > threshold || vx > 0.24) {
          targetFloat = baseIndex - 1;
        }

        const initialVelocity = (-vx * 1000) / stepPx;
        bestSellingSuppressClickUntil = Date.now() + 340;
        animateBestSellingTo(targetFloat, { initialVelocity });
      }
      gestureLocked = null;
    }

    wrap.addEventListener('touchend', finishTouch, { passive: true });
    wrap.addEventListener('touchcancel', finishTouch, { passive: true });

    // Desktop Mouse Drag Support
    let mouseDown = false;
    let mouseHasDragged = false;
    let mouseStartX = 0;
    let mouseDragStartFloat = 0;
    let mouseDx = 0;
    let mouseSamples = [];
    let mouseRaf = null;

    wrap.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || e.target.closest('.bs-carousel-nav')) return;
      const cards = el.bestSellingTrack.querySelectorAll('.product-card');
      if (cards.length <= 1) return;

      stopBestSellingSpring();
      measureBestSellingMetrics();

      mouseDown = true;
      mouseHasDragged = false;
      mouseDx = 0;
      mouseDragStartFloat = bestSellingFloatIndex;
      mouseStartX = e.clientX;
      mouseSamples = [{ x: mouseStartX, t: performance.now() }];
    });

    window.addEventListener('mousemove', (e) => {
      if (!mouseDown) return;
      const dx = e.clientX - mouseStartX;
      if (!mouseHasDragged && Math.abs(dx) > 6) {
        mouseHasDragged = true;
        wrap.classList.add('is-dragging');
      }
      if (!mouseHasDragged) return;

      mouseDx = dx;
      mouseSamples.push({ x: e.clientX, t: performance.now() });
      if (mouseSamples.length > 6) mouseSamples.shift();

      if (!mouseRaf) {
        mouseRaf = requestAnimationFrame(() => {
          mouseRaf = null;
          if (!mouseDown) return;
          const dragDelta = Math.max(-1.25, Math.min(1.25, mouseDx / bestSellingMetrics.stepPx));
          bestSellingFloatIndex = mouseDragStartFloat - dragDelta;
          renderBestSellingFrame(bestSellingFloatIndex);
        });
      }
    });

    window.addEventListener('mouseup', () => {
      if (!mouseDown) return;
      mouseDown = false;
      wrap.classList.remove('is-dragging');
      if (mouseRaf) {
        cancelAnimationFrame(mouseRaf);
        mouseRaf = null;
      }

      if (mouseHasDragged) {
        const now = performance.now();
        const recent = mouseSamples.filter(s => now - s.t <= 95);
        let vx = 0;
        if (recent.length >= 2) {
          const dt = Math.max(8, recent[recent.length - 1].t - recent[0].t);
          vx = (recent[recent.length - 1].x - recent[0].x) / dt;
        }

        const stepPx = bestSellingMetrics.stepPx;
        const threshold = Math.min(44, stepPx * 0.24);
        const baseIndex = Math.round(mouseDragStartFloat);

        let targetFloat = Math.round(bestSellingFloatIndex);
        if (mouseDx < -threshold || vx < -0.25) {
          targetFloat = baseIndex + 1;
        } else if (mouseDx > threshold || vx > 0.25) {
          targetFloat = baseIndex - 1;
        }

        const initialVelocity = (-vx * 1000) / stepPx;
        bestSellingSuppressClickUntil = Date.now() + 280;
        animateBestSellingTo(targetFloat, { initialVelocity });
      }
    });

    // Horizontal trackpad wheel support (ignores vertical scroll)
    let wheelCooldownUntil = 0;
    wrap.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.2 && Math.abs(e.deltaX) > 14) {
        e.preventDefault();
        const now = Date.now();
        if (now < wheelCooldownUntil) return;
        wheelCooldownUntil = now + 320;
        animateBestSellingTo(Math.round(bestSellingTargetFloat) + (e.deltaX > 0 ? 1 : -1));
      }
    }, { passive: false });

    // Responsive height & position sync on resize and font load
    window.addEventListener('resize', () => {
      if (bestSellingResizeRaf) cancelAnimationFrame(bestSellingResizeRaf);
      bestSellingResizeRaf = requestAnimationFrame(() => {
        bestSellingResizeRaf = null;
        measureBestSellingMetrics();
        renderBestSellingFrame(bestSellingFloatIndex);
      });
    }, { passive: true });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        measureBestSellingMetrics();
        renderBestSellingFrame(bestSellingFloatIndex);
      }).catch(() => { });
    }

    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => {
        measureBestSellingMetrics();
        renderBestSellingFrame(bestSellingFloatIndex);
      });
      ro.observe(el.bestSellingSliderWrap);
    }
  }

  function renderBestSellingSlider(products) {
    if (!el.bestSellingTrack) return;

    const prevIds = Array.from(el.bestSellingTrack.querySelectorAll('.product-card:not(.skeleton-card)'))
      .map(c => c.getAttribute('data-id'));
    const nextIds = products.map(p => String(p.id));
    const isSameList = prevIds.length === nextIds.length && prevIds.every((id, i) => id === nextIds[i]);

    if (!isSameList) {
      let html = '';
      products.forEach((p, idx) => {
        html += createProductCardHtml(p, idx);
      });
      el.bestSellingTrack.innerHTML = html;
      el.bestSellingTrack.querySelectorAll('.product-card').forEach(card => {
        if (!card.querySelector('.bs-card-dim')) {
          const dim = document.createElement('div');
          dim.className = 'bs-card-dim';
          dim.setAttribute('aria-hidden', 'true');
          card.appendChild(dim);
        }
      });
      if (bestSellingActiveIndex >= products.length) {
        bestSellingActiveIndex = 0;
      }
      bestSellingFloatIndex = bestSellingActiveIndex;
      bestSellingTargetFloat = bestSellingActiveIndex;
    }

    initBestSellingCarousel();
    measureBestSellingMetrics();
    renderBestSellingFrame(bestSellingFloatIndex);
    requestAnimationFrame(() => {
      measureBestSellingMetrics();
      renderBestSellingFrame(bestSellingFloatIndex);
    });
  }

  // -------------------------------------------------------------
  // CATEGORY PILLS & CONTROLS
  // -------------------------------------------------------------
  function updateCategoryPillsActiveState(catId) {
    const container = el.homepageCategoryPills || el.categoryPills || document.getElementById('homepage-category-pills');
    if (!container) return;
    const targetCat = catId || 'all';
    container.querySelectorAll('.category-nav-pill, .filter-pill').forEach(btn => {
      const btnCat = btn.getAttribute('data-cat') || 'all';
      const isMatch = btnCat === targetCat;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
      if (isMatch) {
        try {
          btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        } catch (_) { }
      }
    });
  }

  function formatCategoryTitle(str) {
    if (!str) return '';
    const clean = String(str).trim();
    // Preserve Title Case matching reference design
    if (clean === clean.toUpperCase() && clean.length > 3) {
      return clean.toLowerCase().replace(/(^|\s|-|\/)([a-z])/g, (_, sep, letter) => sep + letter.toUpperCase());
    }
    return clean;
  }

  function renderCategoryPills() {
    const container = el.homepageCategoryPills || el.categoryPills || document.getElementById('homepage-category-pills');
    if (!container) return;

    let html = `
      <button type="button" class="category-nav-pill filter-pill ${currentCategory === 'all' ? 'active' : ''}" data-cat="all" role="tab" aria-selected="${currentCategory === 'all' ? 'true' : 'false'}">
        All
      </button>
    `;

    allCategories.forEach(cat => {
      const isActive = currentCategory === cat.id;
      const displayName = formatCategoryTitle(cat.name || cat.id);
      html += `
        <button type="button" class="category-nav-pill filter-pill ${isActive ? 'active' : ''}" data-cat="${escapeHtml(cat.id)}" role="tab" aria-selected="${isActive ? 'true' : 'false'}">
          ${escapeHtml(displayName)}
        </button>
      `;
    });

    container.innerHTML = html;

    // Attach click events
    container.querySelectorAll('.category-nav-pill, .filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-cat') || 'all';
        setCategory(cat);
        try {
          btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        } catch (_) { }
      });
    });

    // Auto center current active pill
    try {
      const activeBtn = container.querySelector('.category-nav-pill.active, .filter-pill.active');
      if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
        activeBtn.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'center' });
      }
    } catch (_) { }
  }

  function renderMobileCategories() {
    if (!el.mobileNavLinks) return;

    let html = `
      <a href="#catalog" class="mobile-nav-item ${currentCategory === 'all' ? 'active' : ''}" data-cat="all">
        ALL ${currentSection.toUpperCase()}
      </a>
    `;

    allCategories.forEach(cat => {
      const isActive = currentCategory === cat.id ? 'active' : '';
      html += `
        <a href="#catalog" class="mobile-nav-item ${isActive}" data-cat="${escapeHtml(cat.id)}">
          ${escapeHtml(cat.name)}
        </a>
      `;
    });

    el.mobileNavLinks.innerHTML = html;

    el.mobileNavLinks.querySelectorAll('.mobile-nav-item').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const cat = link.getAttribute('data-cat');
        setCategory(cat);
        closeMobileNav();
        scrollToCatalog();
      });
    });
  }

  function updateDesktopCategoryNav(catId) {
    document.querySelectorAll('.category-nav-link').forEach(link => {
      const cat = link.getAttribute('data-cat');
      const isMatch = cat === catId || (cat === 'all' && (!catId || catId === 'all'));
      link.classList.toggle('active', isMatch);
    });
  }

  function setCategory(catId, options = {}) {
    const nextCat = catId || 'all';
    const { pushHistory = false, skipScroll = false } = options;
    currentCategory = nextCat;
    renderHeaderNav();
    updateCategoryPillsActiveState(nextCat);
    renderCategoryPills();
    renderMobileCategories();
    updateDesktopCategoryNav(nextCat);

    try {
      const url = new URL(window.location);
      if (nextCat === 'all') {
        url.searchParams.delete('category');
      } else {
        url.searchParams.set('category', nextCat);
      }
      if (pushHistory) {
        window.history.pushState({ section: currentSection, category: nextCat }, '', url);
      } else {
        window.history.replaceState({ section: currentSection, category: nextCat }, '', url);
      }
    } catch (_) { }

    fetchProducts();
    if (!skipScroll) {
      scrollToCatalog();
    }
  }

  window.setStoreCategory = setCategory;
  window.scrollToCatalog = scrollToCatalog;

  function scrollToCatalog() {
    const target = document.getElementById('catalog');
    if (!target) return;
    const header = document.querySelector('.header');
    const desktopNav = document.querySelector('.desktop-category-nav');
    const headerH = header ? header.getBoundingClientRect().height : 0;
    const navH = (desktopNav && window.getComputedStyle(desktopNav).display !== 'none')
      ? desktopNav.getBoundingClientRect().height
      : 0;
    const offset = headerH + navH + 12;
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
    window.scrollTo({ top, behavior: 'smooth' });
  }

  // -------------------------------------------------------------
  // PRODUCTS GRID RENDERING (FAST PROGRESSIVE CHUNK ENGINE)
  // -------------------------------------------------------------
  const BATCH_SIZE = 16;
  let progressiveRenderTimer = null;

  function productMatchesCategory(p, catId) {
    if (!catId || catId === 'all') return true;
    const tags = Array.isArray(p.tags)
      ? p.tags.map(t => String(t).toLowerCase())
      : (typeof p.tags === 'string' ? p.tags.toLowerCase() : '');
    const hasTag = (tag) => Array.isArray(tags) ? tags.includes(tag) : tags.includes(`"${tag}"`);
    const nameLower = String(p.name || '').toLowerCase();

    if (catId === 'rings') {
      if (nameLower.includes('earring')) return false;
      return p.category === 'rings' ||
        hasTag('rings') ||
        hasTag('ring') ||
        nameLower.includes(' ring') ||
        nameLower.startsWith('ring ');
    }
    return p.category === catId || hasTag(catId);
  }

  function createCollectionCardHtml(p, index = 0, sectionIndex = 0) {
    const isSoldOut = p.status === 'sold_out' || (p.stock !== undefined && p.stock <= 0);
    const hasDiscount = p.comparePrice && p.comparePrice > p.price;
    const img1 = (p.images && p.images[0]) || FALLBACK_SVG;
    const priceFormatted = `₹${Number(p.price).toLocaleString('en-IN')}`;
    const mrpFormatted = hasDiscount ? `₹${Number(p.comparePrice).toLocaleString('en-IN')}` : '';
    const loadingAttr = (sectionIndex < 2 && index < 4) ? 'eager' : 'lazy';
    const priorityAttr = (sectionIndex === 0 && index < 2) ? 'fetchpriority="high"' : 'fetchpriority="auto"';

    return `
      <article class="collection-card product-card" data-id="${p.id}" data-slug="${escapeHtml(p.slug || p.id)}">
        <a href="/?product=${encodeURIComponent(p.slug || p.id)}" class="collection-card-media" data-open-pdp="${p.id}" draggable="false">
          ${isSoldOut ? '<span class="collection-sold-badge">SOLD OUT</span>' : ''}
          <img src="${escapeHtml(img1)}" alt="${escapeHtml(p.name)}" class="collection-card-img" loading="${loadingAttr}" ${priorityAttr} decoding="async" width="400" height="400" onerror="this.onerror=null;this.src='${FALLBACK_SVG}'">
        </a>
        <div class="collection-card-body">
          <h4 class="collection-card-title">
            <a href="/?product=${encodeURIComponent(p.slug || p.id)}" data-open-pdp="${p.id}">
              ${escapeHtml(p.name)}
            </a>
          </h4>
          <div class="collection-card-bottom">
            <div class="collection-card-prices">
              <span class="collection-price-current">${priceFormatted}</span>
              ${mrpFormatted ? `<span class="collection-price-mrp">${mrpFormatted}</span>` : ''}
            </div>
            <button type="button" class="collection-quick-add-btn ${isSoldOut ? 'is-sold-out' : ''}" data-quick-add="${p.id}" aria-label="Add ${escapeHtml(p.name)} to bag" title="Add to Bag">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </button>
          </div>
        </div>
      </article>
    `;
  }

  let collectionsDelegationBound = false;
  let collectionsSuppressClickUntil = 0;

  function initCollectionsInteractions() {
    if (collectionsDelegationBound || !el.collectionsSectionsWrap) return;
    collectionsDelegationBound = true;

    const wrap = el.collectionsSectionsWrap;

    wrap.addEventListener('click', (e) => {
      const viewAllBtn = e.target.closest('.collection-view-all-btn');
      if (viewAllBtn) {
        e.preventDefault();
        const catId = viewAllBtn.getAttribute('data-view-all-cat');
        if (catId) {
          setCategory(catId, { pushHistory: true });
        }
        return;
      }

      const quickAddBtn = e.target.closest('.collection-quick-add-btn');
      if (quickAddBtn) {
        e.preventDefault();
        e.stopPropagation();
        const id = quickAddBtn.getAttribute('data-quick-add');
        const prod = allProducts.find(p => String(p.id) === String(id)) ||
          bestSellingProducts.find(p => String(p.id) === String(id));
        if (prod) {
          addToCart(prod, null, 1, true);
        }
        return;
      }

      const prevBtn = e.target.closest('.collection-prev-btn');
      const nextBtn = e.target.closest('.collection-next-btn');
      if (prevBtn || nextBtn) {
        e.preventDefault();
        const shell = (prevBtn || nextBtn).closest('.collection-carousel-shell');
        const track = shell?.querySelector('.collection-carousel-track');
        if (track) {
          if (nextBtn && typeof track._appendMoreCards === 'function') {
            track._appendMoreCards();
          }
          const step = Math.max(260, Math.round(track.clientWidth * 0.78));
          track.scrollBy({ left: nextBtn ? step : -step, behavior: 'smooth' });
        }
        return;
      }

      if (Date.now() < collectionsSuppressClickUntil) {
        e.preventDefault();
        return;
      }

      const card = e.target.closest('.collection-card');
      if (card) {
        e.preventDefault();
        const id = card.getAttribute('data-id');
        const prod = allProducts.find(p => String(p.id) === String(id)) ||
          bestSellingProducts.find(p => String(p.id) === String(id));
        if (prod) {
          openPdpModal(prod);
        }
      }
    });

    // Desktop mouse drag horizontal scrolling for collection carousels
    let dragTrack = null;
    let dragStartX = 0;
    let dragStartScroll = 0;
    let dragMoved = false;

    wrap.addEventListener('dragstart', (e) => {
      if (e.target.closest('.collection-carousel-track')) {
        e.preventDefault();
      }
    });

    wrap.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || e.target.closest('button')) return;
      const track = e.target.closest('.collection-carousel-track');
      if (!track) return;
      dragTrack = track;
      dragStartX = e.clientX;
      dragStartScroll = track.scrollLeft;
      dragMoved = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (!dragTrack) return;
      const dx = e.clientX - dragStartX;
      if (!dragMoved && Math.abs(dx) > 6) {
        dragMoved = true;
        dragTrack.classList.add('is-dragging');
      }
      if (dragMoved) {
        dragTrack.scrollLeft = dragStartScroll - dx;
      }
    });

    window.addEventListener('mouseup', () => {
      if (!dragTrack) return;
      if (dragMoved) {
        collectionsSuppressClickUntil = Date.now() + 260;
      }
      dragTrack.classList.remove('is-dragging');
      dragTrack = null;
      dragMoved = false;
    });
  }

  function renderCategoryCollectionSections(products) {
    if (!el.collectionsSectionsWrap) return;

    const INITIAL_PER_CAT = 14;
    let html = '';
    const categoryBuckets = [];

    allCategories.forEach((cat) => {
      const catProducts = products.filter(p => productMatchesCategory(p, cat.id));
      if (catProducts.length === 0) return;

      const secIdx = categoryBuckets.length;
      categoryBuckets.push({ cat, catProducts });
      const initialSlice = catProducts.slice(0, INITIAL_PER_CAT);
      let cardsHtml = '';
      initialSlice.forEach((p, idx) => {
        cardsHtml += createCollectionCardHtml(p, idx, secIdx);
      });

      html += `
        <section class="collection-category-section" data-collection-cat="${escapeHtml(cat.id)}" aria-label="${escapeHtml(cat.name)}">
          <div class="collection-section-header">
            <h3 class="collection-section-title">${escapeHtml(cat.name.toUpperCase())}</h3>
            <a href="/?section=${encodeURIComponent(currentSection)}&category=${encodeURIComponent(cat.id)}" class="collection-view-all-btn" data-view-all-cat="${escapeHtml(cat.id)}">
              View all
            </a>
          </div>
          <div class="collection-carousel-shell">
            <div class="collection-carousel-track" data-collection-track="${escapeHtml(cat.id)}">
              ${cardsHtml}
            </div>
            <button type="button" class="collection-arrow-btn collection-prev-btn is-hidden" aria-label="Scroll ${escapeHtml(cat.name)} left">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <button type="button" class="collection-arrow-btn collection-next-btn" aria-label="Scroll ${escapeHtml(cat.name)} right">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>
          </div>
        </section>
      `;
    });

    el.collectionsSectionsWrap.innerHTML = html;
    initCollectionsInteractions();

    // Progressive horizontal append for large categories + desktop arrow visibility
    el.collectionsSectionsWrap.querySelectorAll('.collection-carousel-track').forEach((track, idx) => {
      const bucket = categoryBuckets[idx];
      if (!bucket) return;

      const shell = track.closest('.collection-carousel-shell');
      const prevBtn = shell?.querySelector('.collection-prev-btn');
      const nextBtn = shell?.querySelector('.collection-next-btn');

      let offset = INITIAL_PER_CAT;
      const total = bucket.catProducts;

      const updateArrows = () => {
        if (!prevBtn || !nextBtn) return;
        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        prevBtn.classList.toggle('is-hidden', track.scrollLeft <= 4);
        nextBtn.classList.toggle('is-hidden', (offset >= total.length && track.scrollLeft >= maxScroll - 4) || maxScroll <= 4);
      };

      track._appendMoreCards = () => {
        if (offset >= total.length) return;
        const nextBatch = total.slice(offset, offset + 16);
        let moreHtml = '';
        nextBatch.forEach((p, i) => {
          moreHtml += createCollectionCardHtml(p, offset + i, idx);
        });
        offset += nextBatch.length;
        track.insertAdjacentHTML('beforeend', moreHtml);
        updateArrows();
      };

      track.addEventListener('scroll', () => {
        if (offset < total.length && track.scrollLeft + track.clientWidth >= track.scrollWidth - 520) {
          track._appendMoreCards();
        }
        updateArrows();
      }, { passive: true });

      requestAnimationFrame(updateArrows);
    });
  }

  function updateCatalogHeaderForView() {
    if (currentSearchQuery) {
      if (el.catalogSectionLabel) el.catalogSectionLabel.textContent = '// SEARCH RESULTS';
      if (el.catalogSectionTitle) el.catalogSectionTitle.textContent = `"${currentSearchQuery.toUpperCase()}"`;
      if (el.catalogBackAllBtn) el.catalogBackAllBtn.style.display = 'inline-flex';
      return;
    }

    if (currentCategory && currentCategory !== 'all') {
      const catObj = allCategories.find(c => c.id === currentCategory);
      if (el.catalogSectionLabel) el.catalogSectionLabel.textContent = '// COLLECTION';
      if (el.catalogSectionTitle) el.catalogSectionTitle.textContent = (catObj ? catObj.name : currentCategory).toUpperCase();
      if (el.catalogBackAllBtn) el.catalogBackAllBtn.style.display = 'inline-flex';
      return;
    }

    if (el.catalogSectionLabel) {
      el.catalogSectionLabel.textContent = currentSection === 'clothing'
        ? 'STREETWEAR APPAREL DEPARTMENT'
        : '316L SURGICAL STEEL ARCHIVE';
    }
    if (el.catalogSectionTitle) {
      el.catalogSectionTitle.textContent = currentSection === 'clothing' ? 'CLOTHING ARCHIVE' : 'ALL COLLECTIONS';
    }
    if (el.catalogBackAllBtn) el.catalogBackAllBtn.style.display = 'none';
  }

  function renderProductsGrid(products, options = {}) {
    if (!el.productsGrid) return;

    if (progressiveRenderTimer) {
      clearTimeout(progressiveRenderTimer);
      if (window.cancelIdleCallback) window.cancelIdleCallback(progressiveRenderTimer);
      progressiveRenderTimer = null;
    }

    updateCatalogHeaderForView();

    if (el.catalogCount) {
      if (currentSection === 'clothing' && products.length === 0) {
        el.catalogCount.textContent = 'COMING SOON / ARCHIVE LOCKED';
      } else {
        el.catalogCount.textContent = `[${products.length} PIECES]`;
      }
    }

    const isAllCollectionsMode = currentCategory === 'all' && !currentSearchQuery && allCategories.length > 0 && products.length > 0;

    if (isAllCollectionsMode && el.collectionsSectionsWrap) {
      el.collectionsSectionsWrap.style.display = 'flex';
      el.productsGrid.style.display = 'none';
      el.productsGrid.innerHTML = '';
      renderCategoryCollectionSections(products);
      return;
    }

    if (el.collectionsSectionsWrap) {
      el.collectionsSectionsWrap.style.display = 'none';
      el.collectionsSectionsWrap.innerHTML = '';
    }
    el.productsGrid.style.display = 'grid';

    if (products.length === 0) {
      if (currentSection === 'clothing') {
        el.productsGrid.innerHTML = `
          <div class="empty-catalog-state">
            <span class="empty-code">// ARCHIVE LOCKED</span>
            <h3>Clothing Drop Coming Soon</h3>
            <p>Our apparel archive is currently being prepared for the upcoming seasonal drop.</p>
            <a href="#accessories" class="btn-archive-primary" id="empty-switch-acc">
              EXPLORE ACCESSORIES
              <span class="btn-arrow">→</span>
            </a>
          </div>
        `;
        const switchBtn = document.getElementById('empty-switch-acc');
        if (switchBtn) {
          switchBtn.addEventListener('click', (e) => {
            e.preventDefault();
            switchSection('accessories');
          });
        }
      } else {
        el.productsGrid.innerHTML = `
          <div class="empty-catalog-state">
            <span class="empty-code">// NO MATCHES FOUND</span>
            <h3>Zero Archive Items Found</h3>
            <p>Try clearing your category filter or search query to view all available pieces.</p>
            <button class="btn-archive-primary" id="empty-clear-filters">
              RESET ALL FILTERS
              <span class="btn-arrow">↺</span>
            </button>
          </div>
        `;
        const clearBtn = document.getElementById('empty-clear-filters');
        if (clearBtn) {
          clearBtn.addEventListener('click', () => {
            currentCategory = 'all';
            currentSearchQuery = '';
            renderHeaderNav();
            renderCategoryPills();
            fetchProducts();
          });
        }
      }
      return;
    }

    const { immediateAll = false } = options;

    // Fast Batch 1: Render first 16 cards immediately (<5ms render time)
    const initialBatch = products.slice(0, BATCH_SIZE);
    let cardsHtml = '';
    initialBatch.forEach((p, idx) => {
      cardsHtml += createProductCardHtml(p, idx);
    });
    el.productsGrid.innerHTML = cardsHtml;
    attachCardListeners(el.productsGrid);

    // If whole list fits in initial batch or caller requested immediate all, finish here
    if (immediateAll || products.length <= BATCH_SIZE) {
      return;
    }

    // Fast Batch 2+: Progressively append remaining cards non-blockingly
    let offset = BATCH_SIZE;
    function renderNextSlice() {
      if (offset >= products.length) return;
      const nextBatch = products.slice(offset, offset + BATCH_SIZE);
      let sliceHtml = '';
      nextBatch.forEach((p, i) => {
        sliceHtml += createProductCardHtml(p, offset + i);
      });
      offset += nextBatch.length;
      el.productsGrid.insertAdjacentHTML('beforeend', sliceHtml);

      if (offset < products.length) {
        if (window.requestIdleCallback) {
          progressiveRenderTimer = window.requestIdleCallback(renderNextSlice, { timeout: 150 });
        } else {
          progressiveRenderTimer = setTimeout(renderNextSlice, 25);
        }
      }
    }

    if (window.requestIdleCallback) {
      progressiveRenderTimer = window.requestIdleCallback(renderNextSlice, { timeout: 100 });
    } else {
      progressiveRenderTimer = setTimeout(renderNextSlice, 20);
    }
  }

  function createProductCardHtml(p, index = 0) {
    const isSoldOut = p.status === 'sold_out' || (p.stock !== undefined && p.stock <= 0);
    const hasDiscount = p.comparePrice && p.comparePrice > p.price;
    const discountPercent = hasDiscount ? Math.round(((p.comparePrice - p.price) / p.comparePrice) * 100) : 0;

    const img1 = (p.images && p.images[0]) || 'https://cdn.zepio.io/blyo/product/ebbe65b3-b81a-448b-a644-09c752b39a3b.webp';
    const img2 = (p.images && p.images[1]) || img1;

    let badgeHtml = '';
    if (isSoldOut) {
      badgeHtml = `<span class="badge badge-sold-out">SOLD OUT</span>`;
    } else if (discountPercent > 0) {
      badgeHtml = `<span class="badge badge-sale">SAVE ${discountPercent}%</span>`;
    } else if (p.newArrival) {
      badgeHtml = `<span class="badge badge-new">NEW</span>`;
    }

    const priceFormatted = `₹${Number(p.price).toLocaleString('en-IN')}`;
    const mrpFormatted = p.comparePrice ? `₹${Number(p.comparePrice).toLocaleString('en-IN')}` : '';

    // Eager and high priority for top 4 cards visible on initial load
    const isEager = index < 4;
    const loadingAttr = isEager ? 'eager' : 'lazy';
    const priorityAttr = isEager ? 'fetchpriority="high"' : 'fetchpriority="low"';

    // Touchscreens don't have hover states, so omitting secondary image cuts mobile image bandwidth in half!
    const secondaryImgHtml = (!isTouchDevice && img2 !== img1)
      ? `<img src="${escapeHtml(img2)}" alt="${escapeHtml(p.name)}" class="product-img product-img-secondary" loading="lazy" decoding="async" width="300" height="400">`
      : '';

    return `
      <article class="product-card" data-id="${p.id}" data-slug="${escapeHtml(p.slug || p.id)}">
        <div class="product-figure">
          <div class="card-badges">
            ${badgeHtml}
          </div>
          <a href="/?product=${encodeURIComponent(p.slug || p.id)}" class="product-media-link" data-open-pdp="${p.id}">
            <img src="${escapeHtml(img1)}" alt="${escapeHtml(p.name)}" class="product-img product-img-primary" loading="${loadingAttr}" ${priorityAttr} decoding="async" width="300" height="400">
            ${secondaryImgHtml}
          </a>
        </div>
        <div class="product-info">
          <div class="product-category">${escapeHtml(p.category)}</div>
          <h3 class="product-title">
            <a href="/?product=${encodeURIComponent(p.slug || p.id)}" data-open-pdp="${p.id}">
              ${escapeHtml(p.name)}
            </a>
          </h3>
          <div class="product-pricing">
            <span class="price-current">${priceFormatted}</span>
            ${mrpFormatted ? `<span class="price-mrp">${mrpFormatted}</span>` : ''}
            ${discountPercent > 0 ? `<span class="price-discount">${discountPercent}% OFF</span>` : ''}
          </div>
        </div>
      </article>
    `;
  }

  function attachCardListeners(container) {
    if (!container) return;

    // Fast event delegation: attaches a single listener on the container
    // completely eliminating individual handler binding overhead on 200+ cards
    if (!container._hasCardDelegation) {
      container._hasCardDelegation = true;
      container.addEventListener('click', (e) => {
        const card = e.target.closest('.product-card');
        if (!card) return;
        e.preventDefault();
        const id = card.getAttribute('data-id');
        const prod = allProducts.find(p => String(p.id) === String(id)) ||
          bestSellingProducts.find(p => String(p.id) === String(id));
        if (prod) {
          openPdpModal(prod);
        }
      }, { passive: false });
    }
  }

  // -------------------------------------------------------------
  // PRODUCT DETAIL PAGE (PDP) MODAL & ROUTING
  // -------------------------------------------------------------
  let savedCatalogScrollY = 0;

  function openPdpModal(product) {
    activeProduct = product;
    activeVariant = (product.variants && product.variants[0]) || '';

    // Record the exact collections area scroll position before opening the modal
    if (!document.body.classList.contains('pdp-open')) {
      savedCatalogScrollY = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    }

    // Reset scroll position to top instantly inside the PDP modal
    const scrollBox = el.pdpModal ? el.pdpModal.querySelector('.pdp-container') : null;
    if (scrollBox) scrollBox.scrollTop = 0;

    renderPdpContent(product);

    el.pdpModal.classList.add('open');
    document.body.classList.add('pdp-open');

    // Update URL query without full page refresh or back-button lag
    try {
      const url = new URL(window.location);
      url.searchParams.set('product', product.slug || product.id);
      window.history.replaceState({ productId: product.id }, '', url);
    } catch (_) { }

    // Update sticky mobile bar
    if (el.stickyTitle) el.stickyTitle.textContent = product.name;
    if (el.stickyPrice) el.stickyPrice.textContent = `₹${Number(product.price).toLocaleString('en-IN')}`;
  }

  function closePdpModal() {
    activeProduct = null;
    el.pdpModal.classList.remove('open');
    document.body.classList.remove('pdp-open');

    // Clear URL query
    try {
      const url = new URL(window.location);
      url.searchParams.delete('product');
      window.history.replaceState({ section: currentSection }, '', url);
    } catch (_) { }

    // MOBILE FIX: Ensure user stays in the collections area at their exact browsing position
    const isMobile = window.innerWidth <= 840 || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    if (isMobile) {
      if (savedCatalogScrollY > 0) {
        window.scrollTo(0, savedCatalogScrollY);
        requestAnimationFrame(() => {
          window.scrollTo(0, savedCatalogScrollY);
          setTimeout(() => {
            window.scrollTo(0, savedCatalogScrollY);
          }, 35);
        });
      } else {
        // Fallback for direct product links: keep visitor in the collections area
        const catalogEl = document.getElementById('catalog');
        if (catalogEl) {
          catalogEl.scrollIntoView({ behavior: 'auto' });
        }
      }
    }
  }

  function renderPdpContent(p) {
    if (!el.pdpTitle) return;
    activeProduct = p;

    const catObj = allCategories.find(c => c.id === p.category);
    const catLabel = formatCategoryTitle(catObj ? catObj.name : (p.category || 'Accessories'));
    el.pdpCategory.textContent = catLabel;
    el.pdpCategory.onclick = () => {
      closePdpModal();
      setCategory(p.category || 'all', { pushHistory: true });
    };

    el.pdpTitle.textContent = p.name;
    const pdpPriceFmt = Number(p.price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    el.pdpPrice.textContent = `₹${pdpPriceFmt}`;
    if (el.stickyTitle) el.stickyTitle.textContent = p.name;
    if (el.stickyPrice) el.stickyPrice.textContent = `₹${Number(p.price).toLocaleString('en-IN')}`;

    const subrow = document.getElementById('pdp-price-subrow');
    if (p.comparePrice && p.comparePrice > p.price) {
      const pdpMrpFmt = Number(p.comparePrice).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const pct = Math.round(((p.comparePrice - p.price) / p.comparePrice) * 100);
      el.pdpMrp.textContent = `₹${pdpMrpFmt}`;
      el.pdpMrp.style.display = 'inline-block';
      el.pdpDiscount.textContent = `-${pct}%`;
      el.pdpDiscount.style.display = 'inline-flex';
      if (subrow) subrow.style.display = 'flex';
    } else {
      el.pdpMrp.style.display = 'none';
      el.pdpDiscount.style.display = 'none';
      if (subrow) subrow.style.display = 'none';
    }

    const isSoldOut = p.status === 'sold_out' || (p.stock !== undefined && p.stock <= 0);
    if (isSoldOut) {
      el.pdpStock.style.display = 'flex';
      el.pdpStock.className = 'pdp-stock-status sold-out';
      el.pdpStock.innerHTML = `<span>●</span> Currently sold out`;
      el.pdpWhatsappBtn.innerHTML = `Enquire restock on WhatsApp`;
    } else {
      el.pdpStock.style.display = 'none';
      el.pdpStock.className = 'pdp-stock-status in-stock';
      el.pdpStock.innerHTML = '';
      el.pdpWhatsappBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.698c.966.527 1.93.811 2.796.811 3.181 0 5.767-2.587 5.768-5.766.001-3.181-2.585-5.798-5.768-5.798zm3.385 8.163c-.145.408-.847.781-1.183.829-.336.048-.775.068-2.223-.529-1.854-.764-3.04-2.653-3.132-2.775-.093-.122-.749-.997-.749-1.902 0-.904.472-1.349.64-1.533.168-.184.368-.23.491-.23.123 0 .245.001.353.007.113.005.263-.043.412.316.153.368.522 1.272.568 1.365.046.092.077.2.015.323-.061.123-.092.2-.184.307-.092.107-.194.24-.277.323-.092.092-.189.193-.081.378.107.185.477.787 1.025 1.275.707.63 1.303.825 1.488.917.184.092.292.077.4-.046.108-.123.461-.537.584-.722.123-.184.246-.153.414-.092.169.061 1.074.507 1.258.6.184.092.307.138.353.215.046.077.046.446-.099.854z"/>
        </svg>
        <span>Order on WhatsApp</span>
      `;
    }

    el.pdpDesc.textContent = p.description || 'Crafted with premium surgical-grade 316L stainless steel for an elevated dark streetwear aesthetic.';

    // Gallery Images
    const images = Array.isArray(p.images) && p.images.length > 0 ? p.images : ['https://cdn.zepio.io/blyo/product/ebbe65b3-b81a-448b-a644-09c752b39a3b.webp'];
    el.pdpMainImg.decoding = 'async';
    el.pdpMainImg.onerror = () => {
      el.pdpMainImg.onerror = null;
      el.pdpMainImg.src = FALLBACK_SVG;
    };
    el.pdpMainImg.src = images[0];

    let thumbsHtml = '';
    images.forEach((img, idx) => {
      thumbsHtml += `
        <div class="pdp-thumb ${idx === 0 ? 'active' : ''}" data-thumb-src="${escapeHtml(img)}">
          <img src="${escapeHtml(img)}" alt="${escapeHtml(p.name)} thumbnail ${idx + 1}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${FALLBACK_SVG}'">
        </div>
      `;
    });
    el.pdpThumbs.innerHTML = thumbsHtml;

    const counterPill = document.getElementById('pdp-img-counter');
    const tagsContainer = document.getElementById('pdp-tags-pills');
    const imgBox = document.getElementById('pdp-main-img-box');
    let activeImgIndex = 0;

    function updateCounterPill() {
      if (counterPill) {
        counterPill.textContent = `${activeImgIndex + 1} / ${images.length}`;
      }
    }

    function selectGalleryImage(idx) {
      if (images.length === 0) return;
      activeImgIndex = ((idx % images.length) + images.length) % images.length;
      el.pdpMainImg.src = images[activeImgIndex];
      el.pdpThumbs.querySelectorAll('.pdp-thumb').forEach((t, i) => t.classList.toggle('active', i === activeImgIndex));
      updateCounterPill();
    }

    updateCounterPill();
    if (counterPill) {
      counterPill.onclick = images.length > 1 ? () => selectGalleryImage(activeImgIndex + 1) : null;
      counterPill.style.cursor = images.length > 1 ? 'pointer' : 'default';
    }

    // Dynamic Product Tags / Category Pills
    if (tagsContainer) {
      const pillLabels = [];
      const seen = new Set();
      const pushPill = (lbl) => {
        const clean = String(lbl || '').trim().toLowerCase();
        if (!clean || seen.has(clean)) return;
        seen.add(clean);
        pillLabels.push(clean);
      };
      if (Array.isArray(p.tags)) {
        p.tags.forEach(pushPill);
      }
      if (catLabel) pushPill(catLabel);
      if (p.section && p.section === 'accessories' && pillLabels.length < 3) {
        pushPill('316l steel');
      }
      tagsContainer.innerHTML = pillLabels.slice(0, 3).map(lbl =>
        `<span class="pdp-tag-pill">${escapeHtml(lbl)}</span>`
      ).join('');
    }

    el.pdpThumbs.querySelectorAll('.pdp-thumb').forEach((thumb, idx) => {
      thumb.addEventListener('click', () => {
        selectGalleryImage(idx);
      });
    });

    if (imgBox && !imgBox._hasGallerySwipe) {
      imgBox._hasGallerySwipe = true;
      let gx0 = 0;
      let gy0 = 0;
      imgBox.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        gx0 = e.touches[0].clientX;
        gy0 = e.touches[0].clientY;
      }, { passive: true });
      imgBox.addEventListener('touchend', (e) => {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - gx0;
        const dy = e.changedTouches[0].clientY - gy0;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2 && typeof imgBox._onSwipe === 'function') {
          imgBox._onSwipe(dx < 0 ? 1 : -1);
        }
      }, { passive: true });
    }
    if (imgBox) {
      imgBox._onSwipe = images.length > 1 ? (dir) => selectGalleryImage(activeImgIndex + dir) : null;
    }

    // Variants (hide redundant single "Standard" pill while keeping activeVariant = "Standard")
    const hasCustomVariants = Array.isArray(p.variants) && p.variants.length > 0 &&
      !(p.variants.length === 1 && /^standard$/i.test(String(p.variants[0]).trim()));
    if (hasCustomVariants) {
      el.pdpVariantsBox.style.display = 'block';
      let varHtml = '';
      p.variants.forEach((v, idx) => {
        const isSel = idx === 0 ? 'active' : '';
        varHtml += `<button type="button" class="pdp-variant-btn ${isSel}" data-variant="${escapeHtml(v)}">${escapeHtml(v)}</button>`;
      });
      el.pdpVariantsList.innerHTML = varHtml;

      el.pdpVariantsList.querySelectorAll('.pdp-variant-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          el.pdpVariantsList.querySelectorAll('.pdp-variant-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          activeVariant = btn.getAttribute('data-variant');
        });
      });
    } else {
      el.pdpVariantsBox.style.display = 'none';
      activeVariant = (Array.isArray(p.variants) && p.variants[0]) || '';
    }

    // Related Products - deferred slightly so the modal opens at pure 60fps first
    window.requestAnimationFrame(() => {
      renderInstantRelated(p.id, p.category);
    });
  }

  function renderInstantRelated(id, category) {
    if (!el.pdpRelatedGrid) return;

    // Pick related pieces synchronously from memory
    let related = allProducts.filter(p => String(p.id) !== String(id) && p.category === category);
    if (related.length < 4) {
      const others = allProducts.filter(p => String(p.id) !== String(id) && p.category !== category);
      related = related.concat(others);
    }
    related = related.slice(0, 4);

    if (related.length > 0) {
      let relatedHtml = '';
      related.forEach(rel => {
        relatedHtml += createProductCardHtml(rel);
      });
      el.pdpRelatedGrid.innerHTML = relatedHtml;
      attachCardListeners(el.pdpRelatedGrid);
    } else {
      el.pdpRelatedGrid.innerHTML = '';
    }
  }

  // -------------------------------------------------------------
  // SEARCH SYSTEM (DEPARTMENT-AWARE REAL-TIME LIVE FILTER)
  // -------------------------------------------------------------
  function openSearchModal() {
    el.searchModal.classList.add('open');
    el.searchInput.value = '';
    el.searchInput.focus();
    renderSearchResults('');
  }

  function closeSearchModal() {
    el.searchModal.classList.remove('open');
  }

  function renderSearchResults(query) {
    const q = query.trim().toLowerCase();
    if (!q) {
      el.searchResultCount.textContent = `TYPE TO SEARCH ALL ${currentSection.toUpperCase()} PIECES`;
      el.searchResults.innerHTML = '';
      return;
    }

    const matches = allProducts.filter(p => {
      const n = (p.name || '').toLowerCase();
      const c = (p.category || '').toLowerCase();
      const d = (p.description || '').toLowerCase();
      return n.includes(q) || c.includes(q) || d.includes(q);
    });

    el.searchResultCount.textContent = `FOUND ${matches.length} PIECES IN ${currentSection.toUpperCase()} MATCHING "${query}"`;

    if (matches.length === 0) {
      el.searchResults.innerHTML = `<p style="text-align: center; color: var(--text-muted); padding: 3rem 0;">No matching ${currentSection} pieces found.</p>`;
      return;
    }

    let html = `<div class="products-grid">`;
    matches.slice(0, 16).forEach(m => {
      html += createProductCardHtml(m);
    });
    html += `</div>`;

    el.searchResults.innerHTML = html;
    attachCardListeners(el.searchResults);
  }

  // =========================================================================
  // CART DRAWER ENGINE & LOCALSTORAGE PERSISTENCE
  // =========================================================================
  function saveCart() {
    try {
      localStorage.setItem('accessify_cart_v1', JSON.stringify(cart));
    } catch (_) { }
    updateCartUI();
  }

  function updateCartUI() {
    const totalQty = cart.reduce((sum, item) => sum + (Number(item.qty) || 1), 0);
    const subtotal = cart.reduce((sum, item) => sum + (Number(item.price || 0) * (Number(item.qty) || 1)), 0);

    // Update Header Bag Badge
    if (el.cartBadgeCount) {
      if (totalQty > 0) {
        el.cartBadgeCount.textContent = totalQty > 99 ? '99+' : totalQty;
        el.cartBadgeCount.style.display = 'inline-flex';
      } else {
        el.cartBadgeCount.style.display = 'none';
      }
    }

    // Update Drawer Header Count
    if (el.cartHeaderCount) {
      el.cartHeaderCount.textContent = `(${totalQty})`;
    }

    // Update Drawer Totals
    if (el.cartSubtotalVal) el.cartSubtotalVal.textContent = `₹${subtotal.toLocaleString('en-IN')}`;
    if (el.cartTotalVal) el.cartTotalVal.textContent = `₹${subtotal.toLocaleString('en-IN')}`;

    // Render Drawer Items List
    if (el.cartItemsList) {
      if (cart.length === 0) {
        el.cartItemsList.innerHTML = `
          <div class="cart-empty-state">
            <svg class="cart-empty-icon" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            <h3>Your Bag Is Empty</h3>
            <p>Explore our heavy 316L stainless steel jewelry and streetwear apparel archives.</p>
            <button type="button" class="btn-checkout-primary" id="btn-cart-empty-explore" style="max-width: 220px; min-height: 44px; font-size: 0.78rem;">
              EXPLORE ARCHIVE
            </button>
          </div>
        `;
        const exploreBtn = document.getElementById('btn-cart-empty-explore');
        if (exploreBtn) {
          exploreBtn.addEventListener('click', () => {
            closeCartDrawer();
            scrollToCatalog();
          });
        }
        if (el.cartCheckoutBtn) el.cartCheckoutBtn.disabled = true;
      } else {
        let itemsHtml = '';
        cart.forEach((item, idx) => {
          const itemImg = item.image || FALLBACK_SVG;
          const itemPriceFormatted = `₹${Number(item.price).toLocaleString('en-IN')}`;
          itemsHtml += `
            <div class="cart-item-card" data-cart-idx="${idx}">
              <div class="cart-item-thumb">
                <img src="${escapeHtml(itemImg)}" alt="${escapeHtml(item.name)}" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_SVG}'">
              </div>
              <div class="cart-item-info">
                <div>
                  <div class="cart-item-name">${escapeHtml(item.name)}</div>
                  ${item.variant ? `<div class="cart-item-variant">Variant: ${escapeHtml(item.variant)}</div>` : ''}
                </div>
                <div class="cart-item-pricing-stepper">
                  <span class="cart-item-price">${itemPriceFormatted}</span>
                  <div class="cart-stepper">
                    <button type="button" class="cart-stepper-btn" data-action="decrement" data-cart-idx="${idx}" aria-label="Decrease quantity">−</button>
                    <span class="cart-stepper-qty">${item.qty}</span>
                    <button type="button" class="cart-stepper-btn" data-action="increment" data-cart-idx="${idx}" aria-label="Increase quantity">+</button>
                  </div>
                </div>
              </div>
              <button type="button" class="cart-item-remove" data-action="remove" data-cart-idx="${idx}" aria-label="Remove item" title="Remove piece">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
          `;
        });
        el.cartItemsList.innerHTML = itemsHtml;
        if (el.cartCheckoutBtn) el.cartCheckoutBtn.disabled = false;
      }
    }
  }

  function addToCart(product, variant, qty = 1, openDrawer = true) {
    if (!product) return;
    const isSoldOut = product.status === 'sold_out' || (product.stock !== undefined && product.stock <= 0);
    if (isSoldOut) {
      showToast('This piece is currently sold out.', 'error');
      return;
    }

    const chosenVariant = variant || (Array.isArray(product.variants) && product.variants.length > 0 ? product.variants[0] : '');
    const img = (Array.isArray(product.images) && product.images[0]) || '';

    // Check if matching item + variant is already in bag
    const existingIndex = cart.findIndex(item => String(item.productId) === String(product.id) && String(item.variant || '') === String(chosenVariant || ''));
    if (existingIndex > -1) {
      cart[existingIndex].qty += qty;
    } else {
      cart.push({
        id: `cart_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        productId: product.id,
        slug: product.slug || product.id,
        name: product.name,
        variant: chosenVariant,
        price: Number(product.price),
        image: img,
        qty: Math.max(1, qty)
      });
    }

    saveCart();
    showToast(`Added ${product.name} to your bag`);

    if (openDrawer) {
      openCartDrawer();
    }
  }

  function updateCartQty(index, newQty) {
    if (index < 0 || index >= cart.length) return;
    if (newQty <= 0) {
      removeFromCart(index);
    } else {
      cart[index].qty = newQty;
      saveCart();
    }
  }

  function removeFromCart(index) {
    if (index < 0 || index >= cart.length) return;
    const removed = cart.splice(index, 1);
    saveCart();
    if (removed[0]) {
      showToast(`Removed ${removed[0].name} from your bag`);
    }
  }

  function clearCart() {
    cart = [];
    saveCart();
  }

  function openCartDrawer() {
    if (el.cartDrawerOverlay) {
      el.cartDrawerOverlay.classList.add('open');
      el.cartDrawerOverlay.setAttribute('aria-hidden', 'false');
      document.body.classList.add('drawer-open');
    }
  }

  function closeCartDrawer() {
    if (el.cartDrawerOverlay) {
      el.cartDrawerOverlay.classList.remove('open');
      el.cartDrawerOverlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('drawer-open');
    }
  }

  // =========================================================================
  // CHECKOUT & PAYMENT FLOW
  // =========================================================================
  async function loadPaymentConfig() {
    try {
      const res = await fetch(`${API_BASE}/payment-config`);
      const json = await res.json();
      if (json && json.success) {
        paymentConfig.upiId = json.upiId || paymentConfig.upiId;
        paymentConfig.upiName = json.upiName || paymentConfig.upiName;
        const fetchedWa = (json.whatsappNumber || '').trim();
        paymentConfig.whatsappNumber = (fetchedWa && fetchedWa !== '917012408015') ? fetchedWa : '917012400815';
        paymentConfig.deliveryCharge = Number(json.deliveryCharge !== undefined ? json.deliveryCharge : 99);
        paymentConfig.qrImage = json.qrImage || '/assets/images/accessify-upi-payment-qr.png';
      }
    } catch (_) { }
  }

  async function openCheckoutModal() {
    if (cart.length === 0) {
      showToast('Your bag is empty! Please add pieces to checkout.');
      openCartDrawer();
      return;
    }
    closeCartDrawer();
    window.location.href = '/checkout';
  }

  function closeCheckoutModal() {
    if (el.checkoutModalBackdrop) {
      el.checkoutModalBackdrop.classList.remove('open');
      el.checkoutModalBackdrop.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('checkout-open');
    }
  }

  function handleScreenshotSelected(file) {
    if (!file) return;
    const validExts = /\.(jpe?g|png|webp)$/i;
    const validMimes = /^image\/(jpeg|png|webp)$/i;

    if (!validExts.test(file.name) && !validMimes.test(file.type)) {
      showToast('Please upload a valid image (JPG, PNG, or WEBP)', 'error');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast('Image file size must be less than 10MB', 'error');
      return;
    }

    checkoutScreenshotFile = file;

    // Generate local preview
    const reader = new FileReader();
    reader.onload = (e) => {
      if (el.screenshotPreviewImg) el.screenshotPreviewImg.src = e.target.result;
      if (el.screenshotPreviewName) el.screenshotPreviewName.textContent = file.name;
      if (el.screenshotPreviewCard) el.screenshotPreviewCard.style.display = 'flex';
      if (el.screenshotDropzone) el.screenshotDropzone.style.display = 'none';
      if (el.checkoutErrorBox) el.checkoutErrorBox.classList.remove('show');
    };
    reader.readAsDataURL(file);
  }

  function removeScreenshot() {
    checkoutScreenshotFile = null;
    if (el.screenshotFileInput) el.screenshotFileInput.value = '';
    if (el.screenshotPreviewCard) el.screenshotPreviewCard.style.display = 'none';
    if (el.screenshotDropzone) el.screenshotDropzone.style.display = 'block';
  }

  async function handleCheckoutSubmit(e) {
    e.preventDefault();
    if (isSubmittingOrder) return;

    const name = (document.getElementById('chk-name')?.value || '').trim();
    const phone = (document.getElementById('chk-phone')?.value || '').trim().replace(/\D/g, '');
    const email = (document.getElementById('chk-email')?.value || '').trim();
    const house = (document.getElementById('chk-house')?.value || '').trim();
    const street = (document.getElementById('chk-street')?.value || '').trim();
    const city = (document.getElementById('chk-city')?.value || '').trim();
    const state = (document.getElementById('chk-state')?.value || '').trim();
    const pincode = (document.getElementById('chk-pincode')?.value || '').trim().replace(/\D/g, '');
    const landmark = (document.getElementById('chk-landmark')?.value || '').trim();

    function showError(msg) {
      if (el.checkoutErrorBox) {
        el.checkoutErrorBox.textContent = msg;
        el.checkoutErrorBox.classList.add('show');
        el.checkoutErrorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        showToast(msg, 'error');
      }
    }

    if (!name) return showError('Please enter your full name.');
    if (!phone || phone.length !== 10) return showError('Please enter a valid 10-digit mobile / WhatsApp number.');
    if (!house) return showError('Please enter your house name, flat, or building number.');
    if (!street) return showError('Please enter your street, area, or locality.');
    if (!city) return showError('Please enter your city.');
    if (!state) return showError('Please enter your state.');
    if (!pincode || pincode.length !== 6) return showError('Please enter a valid 6-digit PIN code.');
    if (!checkoutScreenshotFile) return showError('Please upload your payment screenshot before placing order.');
    if (cart.length === 0) return showError('Your cart is empty. Please add items to checkout.');

    isSubmittingOrder = true;
    if (el.btnPlaceOrder) el.btnPlaceOrder.disabled = true;
    if (el.btnPlaceOrderText) el.btnPlaceOrderText.style.display = 'none';
    if (el.btnPlaceOrderSpinner) el.btnPlaceOrderSpinner.style.display = 'inline-block';

    try {
      // 1. Upload screenshot
      const formData = new FormData();
      formData.append('screenshot', checkoutScreenshotFile);

      const uploadRes = await fetch(`${API_BASE}/upload-payment-proof`, {
        method: 'POST',
        body: formData
      });
      const uploadJson = await uploadRes.json();
      if (!uploadRes.ok || !uploadJson.success) {
        throw new Error(uploadJson.error || 'Failed to upload payment screenshot');
      }

      const screenshotUrl = uploadJson.url;

      // 2. Submit order to database
      const orderPayload = {
        customer_name: name,
        customer_phone: phone,
        customer_email: email,
        house,
        street,
        city,
        state,
        pincode,
        landmark,
        items: cart,
        payment_screenshot: screenshotUrl
      };

      const orderRes = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload)
      });
      const orderJson = await orderRes.json();
      if (!orderRes.ok || !orderJson.success) {
        throw new Error(orderJson.error || 'Failed to register order');
      }

      const createdOrder = orderJson.data;

      // 3. Save customer details for next checkout convenience
      try {
        localStorage.setItem('accessify_cust_v1', JSON.stringify({
          name, phone, email, house, street, city, state, pincode, landmark
        }));
      } catch (_) { }

      // 4. Construct WhatsApp Order Notification Message with Direct Product Links
      const origin = window.location.origin || 'https://accessify-xi.vercel.app';
      const itemsListFormatted = createdOrder.items.map(it => {
        const varTxt = it.variant ? ` (${it.variant})` : '';
        const prodSlug = it.slug || it.productId || it.id || '';
        const prodUrl = `${origin}/product/${encodeURIComponent(prodSlug)}`;
        return `${it.name}${varTxt}\nQuantity: ${it.qty}\nPrice: ₹${Number(it.price).toLocaleString('en-IN')}\nProduct Link: ${prodUrl}`;
      }).join('\n\n');

      const fullAddress = [createdOrder.house, createdOrder.street, createdOrder.city, createdOrder.state].filter(Boolean).join(', ');

      const waMsg =
        `💎 NEW WEBSITE ORDER 💎

Order ID: ${createdOrder.order_number}

CUSTOMER DETAILS
Name: ${createdOrder.customer_name}
Phone: ${createdOrder.customer_phone}

DELIVERY ADDRESS
${fullAddress}
PIN Code: ${createdOrder.pincode || '—'}
Landmark: ${createdOrder.landmark || 'None'}

ORDERED PRODUCTS:

${itemsListFormatted}

PAYMENT SUMMARY
Product Subtotal: ₹${Number(createdOrder.subtotal).toLocaleString('en-IN')}
Delivery Charge: ₹99
Grand Total: ₹${Number(createdOrder.total_amount).toLocaleString('en-IN')}

Payment Method: UPI
UPI ID: ${paymentConfig.upiId || 'renjudinob@okaxis'}
Payment Status: Screenshot submitted – verification pending

📸 PAYMENT SCREENSHOT
Customer will attach the payment screenshot manually before sending this WhatsApp message.`;

      // Target WhatsApp: strictly +917012400815
      let targetWaNumber = (paymentConfig.whatsappNumber || '917012400815').trim();
      if (!targetWaNumber || targetWaNumber === '917012408015') {
        targetWaNumber = '917012400815';
      }
      const waUrl = `https://wa.me/${targetWaNumber}?text=${encodeURIComponent(waMsg)}`;

      // 5. Retain reference to uploaded file for instant download
      const uploadedFileRef = checkoutScreenshotFile;

      // Clear cart
      clearCart();
      removeScreenshot();
      closeCheckoutModal();

      // 6. Show Success Screen with direct product links and download button
      openOrderSuccessModal(createdOrder, waUrl, uploadedFileRef);

      // Automatically launch WhatsApp window/tab
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      if (isMobile) {
        window.location.href = waUrl;
      } else {
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      }

    } catch (err) {
      console.error('[Checkout Error]', err);
      showError(err.message || 'Something went wrong while submitting your order. Please try again.');
    } finally {
      isSubmittingOrder = false;
      if (el.btnPlaceOrder) el.btnPlaceOrder.disabled = false;
      if (el.btnPlaceOrderText) el.btnPlaceOrderText.style.display = 'inline';
      if (el.btnPlaceOrderSpinner) el.btnPlaceOrderSpinner.style.display = 'none';
    }
  }

  function openOrderSuccessModal(order, waUrl, fileObj) {
    if (el.successOrderId) el.successOrderId.textContent = order.order_number;
    if (el.successCustName) el.successCustName.textContent = order.customer_name;
    if (el.successCustPhone) el.successCustPhone.textContent = order.customer_phone;
    if (el.successCustAddress) el.successCustAddress.textContent = order.shipping_address;
    if (el.successSubtotal) el.successSubtotal.textContent = `₹${Number(order.subtotal).toLocaleString('en-IN')}`;
    if (el.successDelivery) el.successDelivery.textContent = `₹${Number(order.delivery_charge || 99).toLocaleString('en-IN')}`;
    if (el.successOrderTotal) el.successOrderTotal.textContent = `₹${Number(order.total_amount).toLocaleString('en-IN')}`;

    // Render ordered products with direct clickable links
    if (el.successProductsContainer) {
      const origin = window.location.origin || 'https://accessify-xi.vercel.app';
      el.successProductsContainer.innerHTML = (order.items || []).map(it => {
        const prodSlug = it.slug || it.productId || it.id || '';
        const prodUrl = `${origin}/product/${encodeURIComponent(prodSlug)}`;
        const varTxt = it.variant ? `<span style="color:#d4d4d8;"> &bull; ${escapeHtml(it.variant)}</span>` : '';
        return `
          <div class="success-prod-card">
            <div class="success-prod-info">
              <div class="success-prod-name">${escapeHtml(it.name)}${varTxt}</div>
              <div class="success-prod-meta">Quantity: <strong>${it.qty}</strong> &bull; Price: ₹${Number(it.price).toLocaleString('en-IN')}</div>
              <a href="${prodUrl}" target="_blank" rel="noopener noreferrer" class="success-prod-link">
                ${prodUrl} ↗
              </a>
            </div>
            <div style="font-weight:700; color:#ffffff; font-family:var(--font-mono, monospace); font-size:0.85rem;">
              ₹${Number(it.total || (it.price * it.qty)).toLocaleString('en-IN')}
            </div>
          </div>
        `;
      }).join('');
    }

    // Set screenshot preview & lightbox
    const screenshotSrc = order.payment_screenshot || '';
    if (el.successScreenshotThumb) {
      el.successScreenshotThumb.src = screenshotSrc;
      el.successScreenshotThumb.onclick = () => openLightbox(screenshotSrc);
    }

    // Configure Download Screenshot button
    if (el.successDownloadScreenshotBtn) {
      el.successDownloadScreenshotBtn.onclick = () => {
        downloadScreenshot(order, fileObj);
      };
    }

    if (el.successWhatsappBtn) {
      el.successWhatsappBtn.href = waUrl;
    }

    if (el.orderSuccessBackdrop) {
      el.orderSuccessBackdrop.classList.add('open');
      el.orderSuccessBackdrop.setAttribute('aria-hidden', 'false');
      document.body.classList.add('success-open');
    }
  }

  function downloadScreenshot(order, fileObj) {
    const filename = `ACCESSIFY-Payment-${order.order_number || 'order'}.jpg`;
    if (fileObj) {
      const blobUrl = URL.createObjectURL(fileObj);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
      showToast('Screenshot downloaded! Please attach it to WhatsApp message.');
      return;
    }

    if (order.payment_screenshot) {
      fetch(order.payment_screenshot)
        .then(r => r.blob())
        .then(blob => {
          const blobUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = blobUrl;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
          showToast('Screenshot downloaded! Please attach it to WhatsApp message.');
        })
        .catch(() => {
          window.open(order.payment_screenshot, '_blank');
        });
    }
  }

  function closeOrderSuccessModal() {
    if (el.orderSuccessBackdrop) {
      el.orderSuccessBackdrop.classList.remove('open');
      el.orderSuccessBackdrop.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('success-open');
    }
  }

  function openLightbox(src) {
    if (el.lightboxModal && el.lightboxImg) {
      el.lightboxImg.src = src;
      el.lightboxModal.classList.add('open');
      el.lightboxModal.setAttribute('aria-hidden', 'false');
    }
  }

  function closeLightbox() {
    if (el.lightboxModal) {
      el.lightboxModal.classList.remove('open');
      el.lightboxModal.setAttribute('aria-hidden', 'true');
    }
  }

  // -------------------------------------------------------------
  // REAL-TIME GLOBAL SYNCHRONIZATION ENGINE
  // -------------------------------------------------------------
  function initRealtimeSync() {
    let isSyncing = false;
    let isCheckingVersion = false;
    let sseFailures = 0;

    async function handleVersionUpdate(incomingVersion) {
      if (!incomingVersion) return;
      if (currentDbVersion === null) {
        if (!isSyncing) {
          isSyncing = true;
          try {
            await Promise.all([fetchCategories(), fetchProducts(false), fetchBestSellingProducts()]);
          } finally {
            isSyncing = false;
          }
        }
        return;
      }

      if (String(incomingVersion) !== String(currentDbVersion) && !isSyncing) {
        FastCache.clear();
        isSyncing = true;
        try {
          await Promise.all([
            fetchCategories(),
            fetchProducts(true),
            fetchBestSellingProducts()
          ]);
        } finally {
          isSyncing = false;
        }
      }
    }

    async function checkVersionSync() {
      if (isCheckingVersion || isSyncing) return;
      isCheckingVersion = true;
      try {
        const res = await fetch(`${API_BASE}/version?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        await handleVersionUpdate(data.dbVersion);
      } catch (e) {
        // network silent
      } finally {
        isCheckingVersion = false;
      }
    }

    // 1. Server-Sent Events (SSE) Stream for immediate local push & serverless heartbeat
    if (window.EventSource) {
      try {
        sseSource = new EventSource('/api/events');

        sseSource.addEventListener('open', () => {
          sseFailures = 0;
        });

        sseSource.addEventListener('catalog_update', (event) => {
          sseFailures = 0;
          try {
            const data = JSON.parse(event.data);
            handleVersionUpdate(data.version || data.dbVersion);
          } catch (e) {
            console.error('Error handling SSE message:', e);
          }
        });

        sseSource.onerror = () => {
          sseFailures += 1;
          // Close only after consecutive real connection failures so serverless short-lived SSE stays clean
          if (sseFailures >= 4 && sseSource) {
            sseSource.close();
            sseSource = null;
          }
        };
      } catch (err) {
        console.warn('SSE connection failed, falling back to background polling');
      }
    }

    // 2. Fast background version polling (ensures near-instant sync across mobile/serverless)
    setInterval(() => {
      if (document.visibilityState === 'visible') {
        checkVersionSync();
      }
    }, 3500);

    // 3. Sync immediately when shopper returns to the browser tab
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkVersionSync();
      }
    });
    window.addEventListener('focus', checkVersionSync);
  }

  // -------------------------------------------------------------
  // TOAST NOTIFICATIONS
  // -------------------------------------------------------------
  function showToast(msg, isSync = true) {
    if (!el.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `toast ${isSync ? 'toast-sync' : ''}`;
    toast.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M20 6L9 17l-5-5"/>
      </svg>
      <span>${escapeHtml(msg)}</span>
    `;
    el.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(12px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  // -------------------------------------------------------------
  // MOBILE NAVIGATION DRAWER
  // -------------------------------------------------------------
  function openMobileNav() {
    el.mobileNavDrawer?.classList.add('open');
  }

  function closeMobileNav() {
    el.mobileNavDrawer?.classList.remove('open');
  }

  // -------------------------------------------------------------
  // HORIZONTAL CATEGORIES CAROUSEL CONTROLS
  // -------------------------------------------------------------
  let updateVaultArrowsFn = null;

  function initCategoryCarousel() {
    const grid = document.getElementById('categories-vault-grid');
    const prevBtn = document.getElementById('cat-scroll-prev');
    const nextBtn = document.getElementById('cat-scroll-next');

    if (grid) {
      const updateArrows = () => {
        if (!prevBtn || !nextBtn) return;
        const maxScroll = grid.scrollWidth - grid.clientWidth;
        const current = grid.scrollLeft;
        prevBtn.disabled = current <= 5;
        prevBtn.classList.toggle('disabled', current <= 5);
        nextBtn.disabled = current >= maxScroll - 5;
        nextBtn.classList.toggle('disabled', current >= maxScroll - 5);
      };

      updateVaultArrowsFn = updateArrows;

      grid.addEventListener('scroll', updateArrows, { passive: true });
      window.addEventListener('resize', updateArrows, { passive: true });
      setTimeout(updateArrows, 150);

      const getScrollStep = () => Math.max(180, Math.floor(grid.clientWidth * 0.75));

      prevBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        grid.scrollBy({ left: -getScrollStep(), behavior: 'smooth' });
      });

      nextBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        grid.scrollBy({ left: getScrollStep(), behavior: 'smooth' });
      });

      // Mouse drag-to-scroll on desktop
      let isDown = false;
      let startX = 0;
      let scrollLeftPos = 0;
      let dragged = 0;

      grid.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        isDown = true;
        startX = e.pageX - grid.offsetLeft;
        scrollLeftPos = grid.scrollLeft;
        dragged = 0;
      });

      window.addEventListener('mouseup', () => {
        if (isDown) {
          isDown = false;
          grid.classList.remove('is-dragging');
        }
      });

      grid.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        const x = e.pageX - grid.offsetLeft;
        const walk = (x - startX);
        dragged = Math.abs(walk);
        if (dragged > 5) {
          grid.classList.add('is-dragging');
          e.preventDefault();
          grid.scrollLeft = scrollLeftPos - walk;
        }
      });

      // Prevent category click if the user was dragging
      grid.addEventListener('click', (e) => {
        if (dragged > 8) {
          e.preventDefault();
          e.stopPropagation();
          dragged = 0;
        }
      }, true);
    }

    // Also desktop shop-by-category section if present
    const deskGrid = document.getElementById('desktop-category-card-grid');
    const deskPrev = document.getElementById('desktop-cat-prev');
    const deskNext = document.getElementById('desktop-cat-next');
    if (deskGrid) {
      deskPrev?.addEventListener('click', (e) => {
        e.preventDefault();
        deskGrid.scrollBy({ left: -260, behavior: 'smooth' });
      });
      deskNext?.addEventListener('click', (e) => {
        e.preventDefault();
        deskGrid.scrollBy({ left: 260, behavior: 'smooth' });
      });
    }
  }

  function initCategoryNavScroll() {
    const wrap = document.getElementById('category-nav-scroll');
    if (!wrap) return;

    let isDown = false;
    let startX = 0;
    let scrollLeftPos = 0;
    let dragged = 0;

    wrap.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      isDown = true;
      startX = e.pageX - wrap.offsetLeft;
      scrollLeftPos = wrap.scrollLeft;
      dragged = 0;
    });

    window.addEventListener('mouseup', () => {
      if (isDown) {
        isDown = false;
        wrap.classList.remove('is-dragging');
      }
    });

    wrap.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      const x = e.pageX - wrap.offsetLeft;
      const walk = (x - startX);
      dragged = Math.abs(walk);
      if (dragged > 5) {
        wrap.classList.add('is-dragging');
        e.preventDefault();
        wrap.scrollLeft = scrollLeftPos - walk;
      }
    });

    // Suppress click on drag
    wrap.addEventListener('click', (e) => {
      if (dragged > 8) {
        e.preventDefault();
        e.stopPropagation();
        dragged = 0;
      }
    }, true);

    // Initial click binding for static pills if rendered before network categories
    wrap.querySelectorAll('.category-nav-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        if (dragged > 8) return;
        const cat = btn.getAttribute('data-cat') || 'all';
        setCategory(cat);
        try {
          btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        } catch (_) { }
      });
    });
  }

  // -------------------------------------------------------------
  // EVENT LISTENERS INITIALIZATION
  // -------------------------------------------------------------
  function initEventListeners() {
    // Department Switcher Tabs (Desktop & Mobile)
    document.querySelectorAll('.header-dept-tab, .mobile-dept-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const sec = tab.getAttribute('data-dept');
        switchSection(sec);
        if (el.mobileNavDrawer?.classList.contains('open')) {
          closeMobileNav();
        }
      });
    });

    // Hero WhatsApp Button
    el.heroWhatsappBtn?.addEventListener('click', () => {
      openWhatsApp(null);
    });

    // Hero Explore Button
    el.heroExploreBtn?.addEventListener('click', () => {
      scrollToCatalog();
    });

    // Category sorting dropdown
    el.sortSelect?.addEventListener('change', (e) => {
      currentSort = e.target.value;
      fetchProducts();
    });

    // Header Category Nav Links
    document.querySelectorAll('[data-header-cat]').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const cat = link.getAttribute('data-header-cat');
        setCategory(cat);
      });
    });

    // Search events
    el.searchBtn?.addEventListener('click', openSearchModal);
    document.getElementById('desktop-search-trigger')?.addEventListener('click', openSearchModal);
    el.searchCloseBtn?.addEventListener('click', closeSearchModal);
    el.searchInput?.addEventListener('input', (e) => {
      renderSearchResults(e.target.value);
    });

    // Desktop Category Navigation Links
    document.querySelectorAll('.category-nav-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const cat = link.getAttribute('data-cat') || 'all';
        setCategory(cat);
      });
    });

    // Desktop Shop By Category Square Cards
    document.querySelectorAll('.category-square-card').forEach(card => {
      card.addEventListener('click', (e) => {
        e.preventDefault();
        const cat = card.getAttribute('data-cat') || 'all';
        setCategory(cat);
      });
    });

    document.getElementById('desktop-view-all-cats')?.addEventListener('click', (e) => {
      e.preventDefault();
      setCategory('all');
    });

    // Mobile nav toggle
    document.querySelectorAll('#menu-toggle, .menu-toggle').forEach(btn => {
      btn.addEventListener('click', openMobileNav);
    });
    el.mobileNavClose?.addEventListener('click', closeMobileNav);
    el.mobileNavDrawer?.addEventListener('click', (e) => {
      if (e.target === el.mobileNavDrawer) closeMobileNav();
    });

    // PDP Modal close
    el.pdpCloseBtn?.addEventListener('click', closePdpModal);
    el.pdpModal?.addEventListener('click', (e) => {
      if (e.target === el.pdpModal) closePdpModal();
    });

    // PDP Add to Bag Action
    el.pdpAddCartBtn?.addEventListener('click', () => {
      if (activeProduct) {
        addToCart(activeProduct, activeVariant, 1, true);
      }
    });

    // PDP Buy Now Action
    el.pdpBuyNowBtn?.addEventListener('click', () => {
      if (activeProduct) {
        addToCart(activeProduct, activeVariant, 1, false);
        closePdpModal();
        window.location.href = '/checkout';
      }
    });

    // PDP WhatsApp Action (Enquiry)
    el.pdpWhatsappBtn?.addEventListener('click', () => {
      if (activeProduct) {
        openWhatsApp(activeProduct, activeVariant);
      }
    });

    // Sticky Mobile Bar Actions
    el.stickyAddCartBtn?.addEventListener('click', () => {
      if (activeProduct) {
        addToCart(activeProduct, activeVariant, 1, true);
      }
    });

    el.stickyBuyNowBtn?.addEventListener('click', () => {
      if (activeProduct) {
        addToCart(activeProduct, activeVariant, 1, false);
        closePdpModal();
        window.location.href = '/checkout';
      }
    });

    el.stickyWhatsappBtn?.addEventListener('click', () => {
      if (activeProduct) {
        openWhatsApp(activeProduct, activeVariant);
      }
    });

    // Cart Drawer Actions
    el.headerCartBtn?.addEventListener('click', openCartDrawer);
    el.cartDrawerClose?.addEventListener('click', closeCartDrawer);
    el.cartDrawerOverlay?.addEventListener('click', (e) => {
      if (e.target === el.cartDrawerOverlay) closeCartDrawer();
    });

    // Cart Item Stepper & Removal (Event Delegation)
    el.cartItemsList?.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const idx = parseInt(btn.getAttribute('data-cart-idx'), 10);
      if (isNaN(idx)) return;

      if (action === 'increment') {
        updateCartQty(idx, (cart[idx]?.qty || 1) + 1);
      } else if (action === 'decrement') {
        updateCartQty(idx, (cart[idx]?.qty || 1) - 1);
      } else if (action === 'remove') {
        removeFromCart(idx);
      }
    });

    // Proceed to Checkout
    el.cartCheckoutBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      if (cart.length === 0) {
        showToast('Your bag is empty! Please add pieces to checkout.');
        return;
      }
      closeCartDrawer();
      window.location.href = '/checkout';
    });

    // Checkout Modal Close
    el.checkoutModalClose?.addEventListener('click', closeCheckoutModal);
    el.checkoutModalBackdrop?.addEventListener('click', (e) => {
      if (e.target === el.checkoutModalBackdrop) closeCheckoutModal();
    });

    // Copy Amount Button
    el.btnCopyAmount?.addEventListener('click', () => {
      const subtotal = cart.reduce((sum, item) => sum + (Number(item.price || 0) * (Number(item.qty) || 1)), 0);
      const total = subtotal + Number(paymentConfig.deliveryCharge || 0);
      if (navigator.clipboard) {
        navigator.clipboard.writeText(String(total)).then(() => {
          const orig = el.btnCopyAmount.textContent;
          el.btnCopyAmount.textContent = 'COPIED!';
          setTimeout(() => el.btnCopyAmount.textContent = orig, 1800);
          showToast(`Copied amount ₹${total} to clipboard`);
        });
      }
    });

    // Copy UPI ID Button
    el.btnCopyUpiId?.addEventListener('click', () => {
      const upiId = paymentConfig.upiId || 'renjudinob@okaxis';
      const markCopied = () => {
        const orig = el.btnCopyUpiId.textContent;
        el.btnCopyUpiId.textContent = 'COPIED!';
        setTimeout(() => el.btnCopyUpiId.textContent = orig, 1800);
        showToast(`Copied UPI ID "${upiId}" to clipboard`);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(upiId).then(markCopied).catch(() => {
          fallbackCopyText(upiId);
          markCopied();
        });
      } else {
        fallbackCopyText(upiId);
        markCopied();
      }
    });

    // Screenshot file upload handling
    el.screenshotDropzone?.addEventListener('click', () => {
      el.screenshotFileInput?.click();
    });

    el.screenshotFileInput?.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        handleScreenshotSelected(e.target.files[0]);
      }
    });

    // Drag and drop for screenshot dropzone
    el.screenshotDropzone?.addEventListener('dragover', (e) => {
      e.preventDefault();
      el.screenshotDropzone.classList.add('dragover');
    });

    el.screenshotDropzone?.addEventListener('dragleave', () => {
      el.screenshotDropzone.classList.remove('dragover');
    });

    el.screenshotDropzone?.addEventListener('drop', (e) => {
      e.preventDefault();
      el.screenshotDropzone.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleScreenshotSelected(e.dataTransfer.files[0]);
      }
    });

    el.btnReplaceScreenshot?.addEventListener('click', () => {
      el.screenshotFileInput?.click();
    });

    el.btnRemoveScreenshot?.addEventListener('click', () => {
      removeScreenshot();
    });

    el.screenshotPreviewImg?.addEventListener('click', () => {
      if (el.screenshotPreviewImg.src) {
        openLightbox(el.screenshotPreviewImg.src);
      }
    });

    // Checkout Form Submit
    el.checkoutOrderForm?.addEventListener('submit', handleCheckoutSubmit);

    // Order Success Modal Actions
    el.successContinueBtn?.addEventListener('click', () => {
      closeOrderSuccessModal();
      scrollToCatalog();
    });

    // Lightbox modal close
    el.lightboxClose?.addEventListener('click', closeLightbox);
    el.lightboxModal?.addEventListener('click', (e) => {
      if (e.target === el.lightboxModal) closeLightbox();
    });

    // PDP Share Action
    el.pdpShareBtn?.addEventListener('click', () => {
      if (!activeProduct) return;
      const shareUrl = `${window.location.origin}/?product=${encodeURIComponent(activeProduct.slug || activeProduct.id)}`;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(shareUrl).then(() => {
          showToast('Product link copied to clipboard!');
        });
      }
    });

    // FAQ Accordion
    document.querySelectorAll('.faq-question').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const isOpen = item.classList.contains('open');
        document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
        if (!isOpen) item.classList.add('open');
      });
    });

    // Back to All Collections button inside filtered collection view
    el.catalogBackAllBtn?.addEventListener('click', () => {
      currentSearchQuery = '';
      setCategory('all', { pushHistory: true });
    });

    // Handle browser back/forward buttons (Popstate)
    window.addEventListener('popstate', () => {
      const url = new URL(window.location);
      const prodParam = url.searchParams.get('product');
      const secParam = url.searchParams.get('section');
      const path = window.location.pathname.toLowerCase();
      const pathCategory = path.startsWith('/collection/')
        ? decodeURIComponent(path.split('/collection/')[1] || '').replace(/\/+$/, '')
        : '';
      const catParam = url.searchParams.get('category') || pathCategory || 'all';

      if (secParam && secParam !== currentSection) {
        switchSection(secParam, true);
      }

      if (catParam !== currentCategory) {
        setCategory(catParam, { pushHistory: false, skipScroll: false });
      }

      if (prodParam && allProducts.length > 0) {
        const match = allProducts.find(p => p.slug === prodParam || String(p.id) === String(prodParam));
        if (match) openPdpModal(match);
      } else {
        closePdpModal();
      }
    });

    // Escape key to close modals
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closePdpModal();
        closeSearchModal();
        closeMobileNav();
      }
    });
  }

  // -------------------------------------------------------------
  // INITIAL ROUTING & DEEP LINKING
  // -------------------------------------------------------------
  async function initSectionRouting() {
    const url = new URL(window.location);
    const prodParam = url.searchParams.get('product');
    const secParam = url.searchParams.get('section');
    const path = window.location.pathname.toLowerCase();
    const storedSec = sessionStorage.getItem('accessify_active_section');

    // Store original accessories vault HTML once
    if (el.categoriesVaultGrid) {
      originalAccessoriesVaultHtml = el.categoriesVaultGrid.innerHTML;
    }

    // Case 1: Direct link to a product (?product=... or /product/...)
    if (prodParam || path.startsWith('/product/')) {
      const pid = prodParam || path.split('/product/')[1];
      if (pid) {
        try {
          const res = await fetch(`${API_BASE}/products/${encodeURIComponent(pid)}`);
          const json = await res.json();
          if (json.success && json.data) {
            currentSection = json.data.section || 'accessories';
            sessionStorage.setItem('accessify_active_section', currentSection);
            await switchSection(currentSection);
            openPdpModal(json.data);
            return;
          }
        } catch (_) { }
      }
    }

    const pathCategory = path.startsWith('/collection/')
      ? decodeURIComponent(path.split('/collection/')[1] || '').replace(/\/+$/, '')
      : '';
    const catParam = url.searchParams.get('category') || pathCategory || 'all';

    // Case 2: Direct link with section specified via URL (?section=... or /clothing or /accessories)
    if (secParam === 'clothing' || path === '/clothing') {
      currentSection = 'clothing';
      sessionStorage.setItem('accessify_active_section', 'clothing');
      await switchSection('clothing', { initialCategory: catParam });
      return;
    }
    if (secParam === 'accessories' || path === '/accessories') {
      currentSection = 'accessories';
      sessionStorage.setItem('accessify_active_section', 'accessories');
      await switchSection('accessories', { initialCategory: catParam });
      return;
    }

    // Case 3: Returning visitor within same session
    if (storedSec === 'clothing' || storedSec === 'accessories') {
      currentSection = storedSec;
      await switchSection(storedSec, { initialCategory: catParam });
      return;
    }

    // Case 4: Default visitor opening homepage -> directly enter Accessories store
    currentSection = 'accessories';
    await switchSection('accessories', { initialCategory: catParam });
  }

  // -------------------------------------------------------------
  // HELPER ESCAPING
  // -------------------------------------------------------------
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // -------------------------------------------------------------
  // BOOTSTRAP
  // -------------------------------------------------------------
  function applyInstantCachedState() {
    const targetSec = sessionStorage.getItem('accessify_active_section') || currentSection || 'accessories';
    currentSection = targetSec;

    // 1. Categories
    const cachedCats = FastCache.get('cats_' + currentSection);
    if (cachedCats && Array.isArray(cachedCats.data) && cachedCats.data.length > 0) {
      allCategories = cachedCats.data;
      renderHeaderNav();
      renderCategoryPills();
      renderMobileCategories();
      handleVaultCategories();
    }

    // 2. Best Sellers
    const cachedBs = FastCache.get('best_selling');
    if (cachedBs && Array.isArray(cachedBs.data) && cachedBs.data.length > 0) {
      bestSellingProducts = cachedBs.data;
      renderBestSellingSlider(bestSellingProducts);
      if (el.bestSellingSection) el.bestSellingSection.style.display = 'block';
    }

    // 3. Products
    const cachedProds = FastCache.get(`prod_${currentSection}_all_default_`);
    if (cachedProds && Array.isArray(cachedProds.data) && cachedProds.data.length > 0) {
      allProducts = cachedProds.data;
      currentDbVersion = cachedProds.version;
      renderProductsGrid(allProducts, { immediateAll: false });
    }
  }

  async function init() {
    // Purge any stale admin elements from cached DOM
    try {
      document.querySelectorAll('.header-admin-btn, .mobile-admin-link, a[href*="/admin"]').forEach(el => {
        if (el.closest('.header') || el.closest('.mobile-nav-drawer') || el.classList.contains('header-admin-btn') || el.classList.contains('mobile-admin-link')) {
          el.remove();
        }
      });
    } catch (_) { }

    initEventListeners();
    initCategoryCarousel();
    initCategoryNavScroll();
    updateCartUI();

    // 1. Instant 0ms paint from local cache if returning customer
    applyInstantCachedState();

    // 2. Parallel network bootstrap: Launch section routing, best sellers and payment config concurrently
    await Promise.all([
      initSectionRouting(),
      fetchBestSellingProducts(),
      loadPaymentConfig()
    ]);

    initRealtimeSync();
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
