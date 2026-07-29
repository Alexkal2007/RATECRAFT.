/* ==========================================================================
   RateCraft — script.js
   Zero dependencies. Vanilla ES6+. All rating/data persistence via localStorage.
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ *
   * 1. SEED DATA (fake servers) — colors are pure CSS, no copyrighted art
   * ------------------------------------------------------------------ */
  var SEED_SERVERS = [
    { id: "skyblock-legends", name: "SkyBlock Legends", ip: "play.skyblocklegends.gg", tag: "SkyBlock",
      desc: "Island-building SkyBlock with custom quests, player shops, and weekly community events.",
      colorA: "#5CB85C", colorB: "#2f6b30", seedAvg: 4.6, seedCount: 812 },
    { id: "factions-war", name: "Factions War", ip: "play.factionswar.net", tag: "Factions",
      desc: "PvP-driven factions server with raidable bases, custom enchants, and seasonal wipes.",
      colorA: "#D9534F", colorB: "#7a2622", seedAvg: 4.2, seedCount: 431 },
    { id: "creative-canvas", name: "Creative Canvas", ip: "play.creativecanvas.io", tag: "Creative",
      desc: "Unlimited WorldEdit creative server for builders — plots, contests, and a friendly community.",
      colorA: "#5BC0DE", colorB: "#2a6b7a", seedAvg: 4.8, seedCount: 1024 },
    { id: "hardcore-hollow", name: "Hardcore Hollow", ip: "play.hchollow.net", tag: "Hardcore",
      desc: "One life, no respawns. A brutal hardcore survival server for players who want real stakes.",
      colorA: "#8B5E3C", colorB: "#4a3320", seedAvg: 4.4, seedCount: 265 },
    { id: "mega-minigames", name: "Mega Minigames", ip: "play.megaminigames.gg", tag: "Minigames",
      desc: "Bed Wars, SkyWars, and 10+ minigames with ranked ladders and seasonal rewards.",
      colorA: "#F0AD4E", colorB: "#8a5f1f", seedAvg: 4.5, seedCount: 1560 },
    { id: "modded-odyssey", name: "Modded Odyssey", ip: "play.moddedodyssey.net", tag: "Modded",
      desc: "Tech + magic modpack server with custom questlines and an active Discord community.",
      colorA: "#9B59B6", colorB: "#5b3268", seedAvg: 4.3, seedCount: 198 },
    { id: "classic-survival", name: "Classic Survival", ip: "play.classicsurvival.gg", tag: "Survival",
      desc: "Vanilla-first survival with light quality-of-life plugins, land claims, and no pay-to-win.",
      colorA: "#6ABF69", colorB: "#356b33", seedAvg: 4.7, seedCount: 940 }
  ];

  /* ------------------------------------------------------------------ *
   * 2. STORAGE HELPERS
   * ------------------------------------------------------------------ */
  var RATINGS_KEY = "ratecraft_ratings_v1";      // { [id]: { sum, count } }
  var MY_VOTES_KEY = "ratecraft_my_votes_v1";    // { [id]: 1-5 }
  var CUSTOM_SERVERS_KEY = "ratecraft_custom_servers_v1"; // [ server, ... ]

  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full/unavailable */ }
  }

  var ratings = loadJSON(RATINGS_KEY, {});     // { id: {sum,count} }
  var myVotes = loadJSON(MY_VOTES_KEY, {});    // { id: 1-5 }
  var customServers = loadJSON(CUSTOM_SERVERS_KEY, []);

  // Seed initial rating aggregates the first time a visitor loads the site,
  // so the leaderboard/stats aren't empty on a fresh browser.
  SEED_SERVERS.forEach(function (s) {
    if (!ratings[s.id]) {
      ratings[s.id] = { sum: Math.round(s.seedAvg * s.seedCount), count: s.seedCount };
    }
  });
  saveJSON(RATINGS_KEY, ratings);

  var ALL_SERVERS = SEED_SERVERS.concat(customServers);

  function getAvg(id) {
    var r = ratings[id];
    if (!r || r.count === 0) return 0;
    return r.sum / r.count;
  }
  function getCount(id) {
    var r = ratings[id];
    return r ? r.count : 0;
  }

  /* ------------------------------------------------------------------ *
   * 3. RENDER: SERVER CARD
   * ------------------------------------------------------------------ */
  function starsHtml(id) {
    var my = myVotes[id] || 0;
    var out = "";
    for (var i = 1; i <= 5; i++) {
      out += '<button type="button" class="' + (i <= my ? "is-filled" : "") +
        '" data-id="' + id + '" data-value="' + i + '" aria-label="Rate ' + i + ' star' + (i > 1 ? "s" : "") + '">\u2605</button>';
    }
    return out;
  }

  function cardHtml(server) {
    return (
      '<article class="server-card" data-id="' + server.id + '" data-name="' + server.name.toLowerCase() + '">' +
        '<div class="server-thumb" style="--thumb-a:' + server.colorA + ';--thumb-b:' + server.colorB + ';">' +
          '<div class="block"></div>' +
          '<span class="server-tag">' + server.tag + '</span>' +
        '</div>' +
        '<div class="server-body">' +
          '<h3>' + server.name + '</h3>' +
          (server.ip ? '<p class="server-ip">' + server.ip + '</p>' : '') +
          '<p class="server-desc">' + server.desc + '</p>' +
          '<div class="star-rating" data-id="' + server.id + '">' + starsHtml(server.id) + '</div>' +
          '<div class="rating-meta">' +
            '<span class="rating-avg" data-avg="' + server.id + '">' + getAvg(server.id).toFixed(1) + ' \u2605</span>' +
            '<span data-count="' + server.id + '">' + getCount(server.id) + ' votes</span>' +
          '</div>' +
        '</div>' +
      '</article>'
    );
  }

  var grid = document.getElementById("serverGrid");
  var emptyMsg = document.getElementById("emptyMsg");

  function renderGrid() {
    grid.innerHTML = ALL_SERVERS.map(cardHtml).join("");
  }

  /* ------------------------------------------------------------------ *
   * 4. RATING INTERACTIONS (click + hover preview)
   * ------------------------------------------------------------------ */
  grid.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-value]");
    if (!btn) return;
    var id = btn.getAttribute("data-id");
    var value = parseInt(btn.getAttribute("data-value"), 10);
    castVote(id, value);
  });

  grid.addEventListener("mouseover", function (e) {
    var btn = e.target.closest(".star-rating button");
    if (!btn) return;
    previewStars(btn.closest(".star-rating"), parseInt(btn.getAttribute("data-value"), 10));
  });
  grid.addEventListener("mouseout", function (e) {
    var group = e.target.closest(".star-rating");
    if (group && !group.contains(e.relatedTarget)) resetStarsDisplay(group);
  });

  function previewStars(group, hoverValue) {
    var buttons = group.querySelectorAll("button");
    buttons.forEach(function (b, i) {
      b.classList.toggle("is-filled", i < hoverValue);
    });
  }
  function resetStarsDisplay(group) {
    var id = group.getAttribute("data-id");
    var my = myVotes[id] || 0;
    var buttons = group.querySelectorAll("button");
    buttons.forEach(function (b, i) {
      b.classList.toggle("is-filled", i < my);
    });
  }

  function castVote(id, value) {
    var r = ratings[id] || { sum: 0, count: 0 };
    var previous = myVotes[id];

    if (previous) {
      // Changing an existing vote: adjust the sum instead of double-counting.
      r.sum = r.sum - previous + value;
    } else {
      r.sum += value;
      r.count += 1;
    }
    ratings[id] = r;
    myVotes[id] = value;

    saveJSON(RATINGS_KEY, ratings);
    saveJSON(MY_VOTES_KEY, myVotes);

    updateCardDisplay(id);
    renderLeaderboard();
    updateHeroStats();
  }

  function updateCardDisplay(id) {
    var group = grid.querySelector('.star-rating[data-id="' + cssEscape(id) + '"]');
    if (group) resetStarsDisplay(group);
    var avgEl = grid.querySelector('[data-avg="' + cssEscape(id) + '"]');
    var countEl = grid.querySelector('[data-count="' + cssEscape(id) + '"]');
    if (avgEl) avgEl.textContent = getAvg(id).toFixed(1) + " \u2605";
    if (countEl) countEl.textContent = getCount(id) + " votes";
  }

  function cssEscape(s) {
    return s.replace(/"/g, '\\"');
  }

  /* ------------------------------------------------------------------ *
   * 5. SEARCH / FILTER
   * ------------------------------------------------------------------ */
  var searchInput = document.getElementById("searchInput");
  searchInput.addEventListener("input", function () {
    var q = searchInput.value.trim().toLowerCase();
    var cards = grid.querySelectorAll(".server-card");
    var visible = 0;
    cards.forEach(function (card) {
      var match = q === "" || card.getAttribute("data-name").indexOf(q) !== -1;
      card.classList.toggle("is-hidden", !match);
      if (match) visible++;
    });
    emptyMsg.style.display = visible === 0 ? "block" : "none";
  });

  /* ------------------------------------------------------------------ *
   * 6. LEADERBOARD (Top Rated)
   * ------------------------------------------------------------------ */
  var leaderboardList = document.getElementById("leaderboardList");

  function renderLeaderboard() {
    var ranked = ALL_SERVERS.slice().sort(function (a, b) {
      var diff = getAvg(b.id) - getAvg(a.id);
      if (diff !== 0) return diff;
      return getCount(b.id) - getCount(a.id);
    });

    if (ranked.length === 0) {
      leaderboardList.innerHTML = '<p class="empty-leaderboard">No servers yet — be the first to add one!</p>';
      return;
    }

    leaderboardList.innerHTML = ranked.map(function (server, i) {
      return (
        '<li>' +
          '<span class="rank">#' + (i + 1) + '</span>' +
          '<span class="lb-thumb" style="background:linear-gradient(135deg,' + server.colorA + ',' + server.colorB + ');"></span>' +
          '<span class="lb-info">' +
            '<span class="lb-name">' + server.name + '</span><br>' +
            '<span class="lb-votes">' + getCount(server.id) + ' votes</span>' +
          '</span>' +
          '<span class="lb-score">' + getAvg(server.id).toFixed(1) + ' \u2605</span>' +
        '</li>'
      );
    }).join("");
  }

  /* ------------------------------------------------------------------ *
   * 7. HERO STATS
   * ------------------------------------------------------------------ */
  function updateHeroStats() {
    var totalVotes = ALL_SERVERS.reduce(function (sum, s) { return sum + getCount(s.id); }, 0);
    var totalSum = ALL_SERVERS.reduce(function (sum, s) {
      var r = ratings[s.id];
      return sum + (r ? r.sum : 0);
    }, 0);
    var overallAvg = totalVotes > 0 ? totalSum / totalVotes : 0;

    document.getElementById("statServerCount").textContent = ALL_SERVERS.length;
    document.getElementById("statVoteCount").textContent = totalVotes.toLocaleString("en-US");
    document.getElementById("statAvg").textContent = overallAvg.toFixed(1);
  }

  /* ------------------------------------------------------------------ *
   * 8. ADD SERVER FORM
   * ------------------------------------------------------------------ */
  var addForm = document.getElementById("addServerForm");
  var addMsg = document.getElementById("addServerMsg");
  var PALETTE = [
    ["#5CB85C", "#2f6b30"], ["#D9534F", "#7a2622"], ["#5BC0DE", "#2a6b7a"],
    ["#F0AD4E", "#8a5f1f"], ["#9B59B6", "#5b3268"], ["#6ABF69", "#356b33"], ["#4FA8D8", "#255d78"]
  ];

  addForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = document.getElementById("srvName").value.trim();
    var ip = document.getElementById("srvIp").value.trim();
    var desc = document.getElementById("srvDesc").value.trim();
    var tag = document.getElementById("srvTag").value;

    addMsg.classList.remove("success", "error");

    if (!name || !desc) {
      addMsg.textContent = "Please fill in at least the server name and description.";
      addMsg.classList.add("error");
      return;
    }

    var id = "custom-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + Date.now().toString(36);
    var color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    var newServer = { id: id, name: name, ip: ip, tag: tag, desc: desc, colorA: color[0], colorB: color[1] };

    customServers.push(newServer);
    ALL_SERVERS.push(newServer);
    saveJSON(CUSTOM_SERVERS_KEY, customServers);

    renderGrid();
    renderLeaderboard();
    updateHeroStats();

    addMsg.textContent = "Your server \"" + name + "\" has been added! Scroll up to find and rate it.";
    addMsg.classList.add("success");
    addForm.reset();
  });

  /* ------------------------------------------------------------------ *
   * 9. NAV: mobile toggle (smooth scroll handled natively via CSS
   *    scroll-behavior; this just closes the mobile menu after a tap)
   * ------------------------------------------------------------------ */
  var navToggle = document.getElementById("navToggle");
  var mainNav = document.getElementById("mainNav");
  navToggle.addEventListener("click", function () {
    var open = mainNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  mainNav.querySelectorAll(".nav-link").forEach(function (link) {
    link.addEventListener("click", function () {
      mainNav.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });

  /* ------------------------------------------------------------------ *
   * 10. LOADER
   * ------------------------------------------------------------------ */
  window.addEventListener("load", function () {
    var loader = document.getElementById("loader");
    setTimeout(function () { loader.classList.add("is-hidden"); }, 350);
  });

  /* ------------------------------------------------------------------ *
   * 11. INIT
   * ------------------------------------------------------------------ */
  renderGrid();
  renderLeaderboard();
  updateHeroStats();
})();
