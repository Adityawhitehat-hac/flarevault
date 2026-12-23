/**
 * FlareVault - minimal interaction layer
 * - Project filter/search
 * - Details drawer (controls/specs)
 */
(function () {
  "use strict";

  var PROJECTS = {
    "trench-flare": {
      title: "Trench Flare",
      status: "Archived",
      subtitle: "Arcade / Survival prototype",
      meta: ["Build v0.1.0", "Status: Archived", "Platform: Web / PC", "Input: Keyboard / Mouse"],
      controls: [
        "WASD / Arrow Keys — Move",
        "Mouse — Aim",
        "Left Click / Space — Fire flare",
        "E — Interact",
        "Esc — Pause"
      ],
      specs: [
        ["Genre", "Arcade / Survival"],
        ["Mode", "Single-player"],
        ["Session", "5-10 min runs"],
        ["Build", "v0.1.0 (archived)"],
        ["Engine", "Prototype build"]
      ],
      notes: "Play Trench Flare directly in your browser — no download or install required. Works with keyboard, mouse, or touch controls.",
      links: [
        { label: "Play", url: "games/trench-flare/" }
      ]
    }
  };

  // Footer year
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Filter/search
  var searchInput = document.getElementById("search");
  var statusFilter = document.getElementById("status-filter");
  var grid = document.getElementById("project-grid");
  var emptyState = document.getElementById("empty-state");
  var cards = grid ? Array.prototype.slice.call(grid.querySelectorAll(".project-card")) : [];

  function normalize(value) {
    return (value || "").toLowerCase().trim();
  }

  function applyFilters() {
    if (!cards.length) return;
    var query = normalize(searchInput ? searchInput.value : "");
    var status = normalize(statusFilter ? statusFilter.value : "all");
    var visibleCount = 0;

    cards.forEach(function (card) {
      var haystack = normalize(
        (card.getAttribute("data-title") || "") + " " +
        (card.getAttribute("data-tags") || "") + " " +
        (card.textContent || "")
      );
      var cardStatus = normalize(card.getAttribute("data-status"));
      var matchesQuery = !query || haystack.indexOf(query) !== -1;
      var matchesStatus = status === "all" || cardStatus === status;
      var visible = matchesQuery && matchesStatus;
      card.style.display = visible ? "" : "none";
      if (visible) visibleCount += 1;
    });

    if (emptyState) emptyState.hidden = visibleCount !== 0;
  }

  if (searchInput) searchInput.addEventListener("input", applyFilters);
  if (statusFilter) statusFilter.addEventListener("change", applyFilters);

  // Details drawer
  var drawer = document.getElementById("details-drawer");
  var backdrop = document.getElementById("drawer-backdrop");
  var closeBtn = document.getElementById("drawer-close");
  var titleEl = document.getElementById("drawer-title");
  var statusEl = document.getElementById("drawer-status");
  var subEl = document.getElementById("drawer-sub");
  var metaEl = document.getElementById("drawer-meta");
  var controlsEl = document.getElementById("drawer-controls");
  var specsEl = document.getElementById("drawer-specs");
  var notesEl = document.getElementById("drawer-notes");
  var linksEl = document.getElementById("drawer-links");
  var lastTrigger = null;

  function clearNode(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function makePill(text) {
    var span = document.createElement("span");
    span.className = "meta-pill";
    span.textContent = text;
    return span;
  }

  function renderDetails(id) {
    var project = PROJECTS[id];
    if (!project || !drawer) return;

    titleEl.textContent = project.title;
    statusEl.textContent = project.status;
    subEl.textContent = project.subtitle || "";

    clearNode(metaEl);
    (project.meta || []).forEach(function (item) {
      metaEl.appendChild(makePill(item));
    });

    clearNode(controlsEl);
    (project.controls || []).forEach(function (item) {
      var li = document.createElement("li");
      li.textContent = item;
      controlsEl.appendChild(li);
    });

    clearNode(specsEl);
    (project.specs || []).forEach(function (pair) {
      var li = document.createElement("li");
      var key = document.createElement("span");
      key.className = "key";
      key.textContent = pair[0] + ": ";
      li.appendChild(key);
      li.appendChild(document.createTextNode(pair[1]));
      specsEl.appendChild(li);
    });

    notesEl.textContent = project.notes || "";

    clearNode(linksEl);
    (project.links || []).forEach(function (link) {
      if (!link || !link.url) return;
      var isExternal = link.url.indexOf("http://") === 0 || link.url.indexOf("https://") === 0;
      var isRelative = link.url.indexOf("/") !== 0 && !isExternal;
      if (!isExternal && !isRelative) return;
      var a = document.createElement("a");
      a.className = "btn btn-small btn-ghost";
      a.href = link.url;
      if (isExternal) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      a.textContent = link.label;
      linksEl.appendChild(a);
    });
    linksEl.style.display = linksEl.children.length ? "" : "none";
  }

  function openDrawer(id, trigger) {
    renderDetails(id);
    lastTrigger = trigger || document.activeElement;
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    if (closeBtn) closeBtn.focus();
  }

  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  }

  document.addEventListener("click", function (event) {
    var detailsBtn = event.target.closest("[data-details]");
    if (detailsBtn) {
      event.preventDefault();
      openDrawer(detailsBtn.getAttribute("data-details"), detailsBtn);
      return;
    }
    if (event.target === backdrop) closeDrawer();
  });

  if (closeBtn) closeBtn.addEventListener("click", closeDrawer);

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && drawer && drawer.classList.contains("is-open")) {
      closeDrawer();
    }
  });
})();
