/* =========================================================
   히프노스 투어 (Hypnos Tour) — Site interactions
   Vanilla JS only. No dependencies.
   - Sticky header state
   - Mobile navigation
   - Smooth scrolling + active nav highlight
   - Archive filter tabs
   - Trip detail modal (native <dialog>)
   - Scroll reveal animations
   ========================================================= */
(function () {
  "use strict";

  var doc = document;
  var header = doc.getElementById("site-header");
  var navToggle = doc.getElementById("nav-toggle");
  var reducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mobileBreakpoint = 900;

  /* ---------- Sticky header ---------- */
  function updateHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 10);
  }

  /* ---------- Mobile navigation ---------- */
  function setNav(open) {
    if (!header || !navToggle) return;
    header.classList.toggle("nav-open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
  }

  if (navToggle && header) {
    navToggle.addEventListener("click", function () {
      setNav(!header.classList.contains("nav-open"));
    });

    doc.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && header.classList.contains("nav-open")) {
        setNav(false);
        navToggle.focus();
      }
    });

    doc.addEventListener("click", function (event) {
      if (!header.classList.contains("nav-open")) return;
      if (!header.contains(event.target)) setNav(false);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > mobileBreakpoint) setNav(false);
    });
  }

  /* ---------- Smooth scroll for in-page links ---------- */
  doc.addEventListener("click", function (event) {
    var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
    if (!link) return;

    var hash = link.getAttribute("href");
    if (!hash || hash === "#") return;

    if (hash === "#top") {
      event.preventDefault();
      setNav(false);
      window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
      if (history.replaceState) history.replaceState(null, "", hash);
      return;
    }

    var target = doc.querySelector(hash);
    if (!target) return;

    event.preventDefault();
    setNav(false);
    target.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start"
    });
    if (history.replaceState) history.replaceState(null, "", hash);
  });

  /* ---------- Active nav highlight ---------- */
  var navLinks = Array.prototype.slice.call(doc.querySelectorAll(".nav-link[data-nav]"));
  var navSections = ["about", "journey", "archive"]
    .map(function (id) {
      return doc.getElementById(id);
    })
    .filter(Boolean);

  function updateActiveNav() {
    if (!navLinks.length || !navSections.length) return;

    var headerHeight = header ? header.offsetHeight : 0;
    var probe = window.scrollY + headerHeight + window.innerHeight * 0.28;
    var currentId = "";

    navSections.forEach(function (section) {
      if (section.offsetTop <= probe) currentId = section.id;
    });

    navLinks.forEach(function (link) {
      if (link.getAttribute("data-nav") === currentId) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  /* ---------- Scroll listener (rAF throttled) ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      updateHeader();
      updateActiveNav();
      ticking = false;
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  updateHeader();
  updateActiveNav();

  /* ---------- Archive filter ---------- */
  var filterButtons = Array.prototype.slice.call(doc.querySelectorAll(".filter-btn"));
  var archiveCards = Array.prototype.slice.call(doc.querySelectorAll("#archive-grid .archive-card"));
  var filterStatus = doc.getElementById("filter-status");
  var filterLabels = { all: "전체", upcoming: "다가오는 여정", past: "다녀온 기록" };
  var realCards = archiveCards.filter(function (card) {
    return card.getAttribute("data-placeholder") !== "true";
  });

  function updateFilterStatus(filter) {
    if (!filterStatus) return;
    var count =
      filter === "all"
        ? realCards.length
        : realCards.filter(function (card) {
            return card.getAttribute("data-status") === filter;
          }).length;

    if (filter === "past" && count === 0) {
      filterStatus.textContent = "다녀온 기록 0건 · 첫 기록을 준비하고 있습니다";
    } else {
      filterStatus.textContent = filterLabels[filter] + " 기록 · " + count + "건";
    }
  }

  function applyFilter(filter) {
    filterButtons.forEach(function (btn) {
      var active = btn.getAttribute("data-filter") === filter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    archiveCards.forEach(function (card) {
      var status = card.getAttribute("data-status");
      var isPlaceholder = card.getAttribute("data-placeholder") === "true";
      var show;

      if (isPlaceholder) {
        show = filter === "all" || filter === "past";
      } else {
        show = filter === "all" || status === filter;
      }

      card.classList.toggle("is-filtered-out", !show);
    });

    updateFilterStatus(filter);
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyFilter(btn.getAttribute("data-filter") || "all");
    });
  });

  /* ---------- Trip detail modal ---------- */
  var modal = doc.getElementById("trip-modal");
  var modalContent = doc.getElementById("trip-modal-content");
  var modalReturnFocus = null;

  function openModal(id) {
    if (!modal || !modalContent) return;
    var template = doc.getElementById("tpl-" + id);
    if (!template) return;

    modalContent.innerHTML = "";
    modalContent.appendChild(template.content.cloneNode(true));

    setNav(false);
    modalReturnFocus = doc.activeElement;

    if (typeof modal.showModal === "function") {
      if (!modal.open) modal.showModal();
    } else {
      modal.setAttribute("open", "");
    }

    modal.scrollTop = 0;
    doc.body.classList.add("modal-open");

    var closeBtn = modal.querySelector("[data-modal-close]");
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (!modal) return;
    if (typeof modal.close === "function" && modal.open) {
      modal.close();
    } else {
      modal.removeAttribute("open");
      doc.body.classList.remove("modal-open");
    }
  }

  doc.addEventListener("click", function (event) {
    var opener = event.target.closest ? event.target.closest("[data-modal-open]") : null;
    if (opener) {
      event.preventDefault();
      openModal(opener.getAttribute("data-modal-open"));
      return;
    }

    var closer = event.target.closest ? event.target.closest("[data-modal-close]") : null;
    if (closer) {
      event.preventDefault();
      closeModal();
    }
  });

  if (modal) {
    // Close when clicking the dimmed backdrop (outside the dialog box)
    modal.addEventListener("click", function (event) {
      if (event.target !== modal) return;
      var rect = modal.getBoundingClientRect();
      var outside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;
      if (outside) closeModal();
    });

    modal.addEventListener("close", function () {
      doc.body.classList.remove("modal-open");
      if (modalReturnFocus && typeof modalReturnFocus.focus === "function") {
        modalReturnFocus.focus();
      }
      modalReturnFocus = null;
    });
  }

  /* ---------- Scroll reveal ---------- */
  var revealEls = Array.prototype.slice.call(doc.querySelectorAll("[data-reveal]"));

  if ("IntersectionObserver" in window && !reducedMotion) {
    var revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" }
    );

    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }
})();
