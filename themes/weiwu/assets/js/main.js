(function () {
  "use strict";

  var root = document.documentElement;
  var body = document.body;

  function fallbackCopy(text) {
    var textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.left = "0";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    var copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (e) {}
    document.body.removeChild(textarea);
    return copied;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  /* Mobile navigation */
  var header = document.getElementById("site-header");
  var navToggle = header ? header.querySelector(".nav-toggle") : null;
  if (navToggle) {
    navToggle.addEventListener("click", function () {
      var open = header.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
  }

  function closeNav() {
    if (header) {
      header.classList.remove("is-open");
    }
    if (navToggle) {
      navToggle.setAttribute("aria-expanded", "false");
    }
  }

  document.querySelectorAll(".site-nav .nav-link").forEach(function (link) {
    link.addEventListener("click", closeNav);
  });
  document.addEventListener("click", function (event) {
    if (header && !header.contains(event.target)) {
      closeNav();
    }
  });

  /* Close open dropdowns when clicking outside or pressing Escape */
  document.addEventListener("click", function (event) {
    document.querySelectorAll("details.dropdown[open]").forEach(function (details) {
      if (!details.contains(event.target)) {
        details.removeAttribute("open");
      }
    });
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeNav();
      document.querySelectorAll("details.dropdown[open]").forEach(function (details) {
        details.removeAttribute("open");
      });
    }
  });

  /* Theme: always follow the operating system setting */
  function applyAutoTheme() {
    if (!window.matchMedia) {
      return;
    }
    var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.themeMode = "auto";
    root.dataset.theme = prefersDark ? "dark" : "light";
  }
  applyAutoTheme();
  if (window.matchMedia) {
    var media = window.matchMedia("(prefers-color-scheme: dark)");
    if (media.addEventListener) {
      media.addEventListener("change", applyAutoTheme);
    }
  }

  /* Search */
  var searchModal = document.getElementById("search-modal");
  var searchInput = document.getElementById("search-input");
  var searchResults = document.getElementById("search-results");
  var searchEmpty = document.getElementById("search-empty");
  var searchOpen = document.getElementById("search-open");
  var searchReturnFocus = null;
  var searchIndex = null;
  var searchLoading = false;
  var searchBackground = Array.prototype.filter.call(body.children, function (element) {
    return element !== searchModal && element.tagName !== "SCRIPT";
  });

  function setSearchBackgroundInert(inert) {
    searchBackground.forEach(function (element) {
      element.inert = inert;
    });
  }

  function getSearchFocusable() {
    if (!searchModal) {
      return [];
    }
    return Array.prototype.slice
      .call(
        searchModal.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      )
      .filter(function (element) {
        return element.getClientRects().length > 0;
      });
  }

  function openSearch() {
    if (!searchModal) {
      return;
    }
    searchReturnFocus = document.activeElement;
    searchModal.classList.add("is-open");
    searchModal.setAttribute("aria-hidden", "false");
    body.classList.add("no-scroll");
    setSearchBackgroundInert(true);
    if (searchInput) {
      searchInput.focus();
      searchInput.select();
    }
    loadSearchIndex();
    performSearch();
  }

  function closeSearch() {
    if (!searchModal) {
      return;
    }
    searchModal.classList.remove("is-open");
    searchModal.setAttribute("aria-hidden", "true");
    body.classList.remove("no-scroll");
    setSearchBackgroundInert(false);
    if (searchReturnFocus && typeof searchReturnFocus.focus === "function") {
      searchReturnFocus.focus();
    }
  }

  function loadSearchIndex() {
    if (searchIndex || searchLoading) {
      return;
    }
    var indexUrl = body.dataset.searchIndex || "/index.json";
    searchLoading = true;
    fetch(indexUrl)
      .then(function (response) {
        if (!response.ok) {
          throw new Error("Search index unavailable");
        }
        return response.json();
      })
      .then(function (data) {
        searchIndex = Array.isArray(data) ? data : [];
        searchLoading = false;
        performSearch();
      })
      .catch(function () {
        searchIndex = [];
        searchLoading = false;
        performSearch();
      });
  }

  function normalize(value) {
    return (value || "").toString().toLowerCase();
  }

  function makeSearchResult(item) {
    var li = document.createElement("li");
    li.className = "search-result";

    var title = document.createElement("div");
    title.className = "search-result-title";
    var link = document.createElement("a");
    link.href = item.permalink;
    link.textContent = item.title || item.permalink;
    title.appendChild(link);
    li.appendChild(title);

    if (item.typeLabel) {
      var meta = document.createElement("div");
      meta.className = "search-result-meta";
      meta.textContent = item.typeLabel;
      li.appendChild(meta);
    }

    if (item.summary) {
      var summary = document.createElement("div");
      summary.className = "search-result-summary";
      summary.textContent = item.summary;
      li.appendChild(summary);
    }

    return li;
  }

  function performSearch() {
    if (!searchModal || !searchResults) {
      return;
    }
    var query = normalize(searchInput ? searchInput.value.trim() : "");
    searchResults.textContent = "";

    if (!query) {
      if (searchEmpty) {
        searchEmpty.hidden = true;
      }
      return;
    }

    if (searchLoading) {
      return;
    }

    var terms = query.split(/\s+/).filter(Boolean);
    var matches = [];
    (searchIndex || []).forEach(function (item) {
      var title = normalize(item.title);
      var content = normalize([item.summary, item.content, item.authors, item.tags].join(" "));
      var score = 0;
      var all = true;
      terms.forEach(function (term) {
        if (title.indexOf(term) !== -1) {
          score += 3;
        } else if (content.indexOf(term) !== -1) {
          score += 1;
        } else {
          all = false;
        }
      });
      if (all) {
        matches.push({ item: item, score: score });
      }
    });

    matches.sort(function (a, b) {
      return b.score - a.score;
    });
    matches.slice(0, 10).forEach(function (match) {
      searchResults.appendChild(makeSearchResult(match.item));
    });
    if (searchEmpty) {
      searchEmpty.hidden = matches.length > 0;
    }
  }

  if (searchOpen) {
    searchOpen.addEventListener("click", openSearch);
  }
  document.querySelectorAll("[data-search-close]").forEach(function (element) {
    element.addEventListener("click", closeSearch);
  });
  if (searchInput) {
    searchInput.addEventListener("input", performSearch);
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Tab" && searchModal && searchModal.classList.contains("is-open")) {
      var focusable = getSearchFocusable();
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey) {
        if (document.activeElement === first || !searchModal.contains(document.activeElement)) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !searchModal.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    }

    if (event.key === "Escape") {
      if (searchModal && searchModal.classList.contains("is-open")) {
        closeSearch();
      }
      var dialog = document.getElementById("citation-dialog");
      if (dialog && dialog.open) {
        dialog.close();
      }
    }

    if ((event.key === "k" || event.key === "K") && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      openSearch();
      return;
    }

    if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) {
      var target = event.target;
      var tag = target && target.tagName ? target.tagName.toLowerCase() : "";
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        (target && target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      openSearch();
    }
  });

  /* Citation dialog */
  var citationDialog = document.getElementById("citation-dialog");
  var citationContent = document.getElementById("citation-content");
  var citationCopy = document.getElementById("citation-copy");
  if (citationDialog) {
    document.querySelectorAll("[data-citation-url]").forEach(function (button) {
      button.addEventListener("click", function () {
        var url = button.getAttribute("data-citation-url");
        if (!url || !citationContent) {
          return;
        }
        fetch(url)
          .then(function (response) {
            if (!response.ok) {
              throw new Error("Citation unavailable");
            }
            return response.text();
          })
          .then(function (text) {
            citationContent.textContent = text;
            if (citationCopy) {
              citationCopy.textContent = citationCopy.dataset.copyLabel || "Copy";
            }
            if (typeof citationDialog.showModal === "function") {
              citationDialog.showModal();
            } else {
              citationDialog.setAttribute("open", "");
            }
          })
          .catch(function () {
            citationContent.textContent = "Citation unavailable.";
            if (typeof citationDialog.showModal === "function") {
              citationDialog.showModal();
            } else {
              citationDialog.setAttribute("open", "");
            }
          });
      });
    });

    document.querySelectorAll("[data-citation-close]").forEach(function (button) {
      button.addEventListener("click", function () {
        if (typeof citationDialog.close === "function") {
          citationDialog.close();
        } else {
          citationDialog.removeAttribute("open");
        }
      });
    });

    if (citationCopy) {
      citationCopy.addEventListener("click", function () {
        if (!citationContent) {
          return;
        }
        var text = citationContent.textContent || "";
        copyText(text).then(function () {
          citationCopy.textContent = citationCopy.dataset.copiedLabel || "Copied";
          setTimeout(function () {
            citationCopy.textContent = citationCopy.dataset.copyLabel || "Copy";
          }, 2000);
        });
      });
    }

    citationDialog.addEventListener("click", function (event) {
      if (event.target === citationDialog && typeof citationDialog.close === "function") {
        citationDialog.close();
      }
    });
  }

  /* Reading progress */
  var progressBar = document.getElementById("reading-progress-bar");
  var articleContent = document.querySelector(".article-content");
  if (progressBar && articleContent) {
    var updateProgress = function () {
      var rect = articleContent.getBoundingClientRect();
      var viewport = window.innerHeight;
      var total = rect.height - viewport;
      var value = total > 0 ? -rect.top / total : 0;
      value = Math.max(0, Math.min(1, value));
      progressBar.style.width = (value * 100) + "%";
    };
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    updateProgress();
  }

  /* Table of contents scroll position */
  var articleToc = document.querySelector(".article-toc");
  if (articleToc) {
    var tocLinks = Array.prototype.slice.call(articleToc.querySelectorAll('a[href^="#"]'));
    var tocTargets = tocLinks
      .map(function (link) {
        var id = link.getAttribute("href").slice(1);
        try {
          id = decodeURIComponent(id);
        } catch (e) {}
        return document.getElementById(id);
      })
      .filter(Boolean);

    if (tocTargets.length) {
      var updateToc = function () {
        var active = tocTargets[0];
        tocTargets.forEach(function (target) {
          if (target.getBoundingClientRect().top <= 110) {
            active = target;
          }
        });
        tocLinks.forEach(function (link) {
          link.classList.toggle("is-active", link.getAttribute("href") === "#" + active.id);
        });
      };
      window.addEventListener("scroll", updateToc, { passive: true });
      window.addEventListener("resize", updateToc);
      updateToc();
    }
  }

  /* Publication archive filters */
  var filterRoot = document.querySelector("[data-pub-filters]");
  if (filterRoot) {
    var pubItems = Array.prototype.slice.call(document.querySelectorAll(".pub-item"));
    var typeButtons = Array.prototype.slice.call(filterRoot.querySelectorAll("[data-filter-type]"));
    var yearButtons = Array.prototype.slice.call(filterRoot.querySelectorAll("[data-filter-year]"));
    var filterEmpty = filterRoot.querySelector("[data-filter-empty]");
    var filterState = { type: "all", year: "all" };

    var updateFilterButtons = function (buttons, datasetKey, stateKey) {
      buttons.forEach(function (button) {
        var active = button.dataset[datasetKey] === filterState[stateKey];
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    };

    var applyPublicationFilters = function () {
      var visible = 0;
      pubItems.forEach(function (item) {
        var types = (item.dataset.pubTypes || "").split(",").filter(Boolean);
        var year = item.dataset.pubYear || "";
        var matchesType = filterState.type === "all" || types.indexOf(filterState.type) !== -1;
        var matchesYear = filterState.year === "all" || year === filterState.year;
        var show = matchesType && matchesYear;
        item.classList.toggle("is-filtered-out", !show);
        if (show) {
          visible += 1;
        }
      });
      if (filterEmpty) {
        filterEmpty.hidden = visible > 0;
      }
    };

    typeButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        filterState.type = button.dataset.filterType;
        updateFilterButtons(typeButtons, "filterType", "type");
        applyPublicationFilters();
      });
    });
    yearButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        filterState.year = button.dataset.filterYear;
        updateFilterButtons(yearButtons, "filterYear", "year");
        applyPublicationFilters();
      });
    });
    applyPublicationFilters();
  }

  /* Back to top */
  var backToTop = document.getElementById("back-to-top");
  if (backToTop) {
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var updateBackToTop = function () {
      backToTop.classList.toggle("is-visible", window.scrollY > 480);
    };
    window.addEventListener("scroll", updateBackToTop, { passive: true });
    updateBackToTop();
    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }
})();
