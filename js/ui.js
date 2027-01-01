(function (root) {
  "use strict";

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatCost(preview) {
    var parts = [];
    if (preview.hours) parts.push(preview.hours + " ч");
    if (preview.charge) parts.push("заряд " + (preview.charge > 0 ? "+" : "") + preview.charge);
    if (preview.reserve) parts.push("резерв " + (preview.reserve > 0 ? "+" : "") + preview.reserve);
    if (!parts.length) parts.push("без затрат");
    return parts.join(" · ");
  }

  function highlightTerms(text, glossary, unlocked, firstOnly) {
    var source = String(text);
    var marks = [];
    (glossary.terms || []).forEach(function (term) {
      var forms = (term.forms || [term.term]).slice().sort(function (a, b) {
        return b.length - a.length;
      });
      var found = false;
      forms.forEach(function (form) {
        if (found && firstOnly) return;
        var from = 0;
        while (from < source.length) {
          var idx = source.indexOf(form, from);
          if (idx === -1) break;
          var before = idx === 0 ? " " : source.charAt(idx - 1);
          var after = idx + form.length >= source.length ? " " : source.charAt(idx + form.length);
          var bound = !KompleksEngine.isWordChar(before) && !KompleksEngine.isWordChar(after);
          var overlaps = marks.some(function (m) { return idx < m.end && idx + form.length > m.start; });
          if (bound && !overlaps) {
            marks.push({ start: idx, end: idx + form.length, id: term.id, form: form });
            found = true;
            if (firstOnly) break;
          }
          from = idx + form.length;
        }
      });
    });
    marks.sort(function (a, b) { return a.start - b.start; });
    var html = "";
    var cursor = 0;
    marks.forEach(function (mark) {
      html += escapeHtml(source.slice(cursor, mark.start));
      html += '<button type="button" class="term" data-term="' + mark.id + '">' + escapeHtml(mark.form) + "</button>";
      cursor = mark.end;
    });
    html += escapeHtml(source.slice(cursor));
    return html;
  }

  function renderMap(scenario, state) {
    var nodes = scenario.nodes;
    var byId = {};
    nodes.forEach(function (n) { byId[n.id] = n; });
    var current = KompleksEngine.findEvent(scenario, state.eventId);
    var currentNode = current ? current.node : "temple";
    if (state.endingId) currentNode = state.flags.returned ? "temple" : (state.flags.visitedStorehouse ? "storehouse" : "trail");

    var svg = '<svg viewBox="0 0 100 100" role="img" aria-label="Карта маршрута">';
    svg += '<rect x="0" y="0" width="100" height="100" fill="#17150f"></rect>';
    svg += '<path d="M0 78 C 20 70, 30 86, 48 74 C 70 60, 78 40, 100 34 L 100 100 L 0 100 Z" fill="#1e2418" opacity="0.9"></path>';
    svg += '<ellipse cx="78" cy="18" rx="16" ry="8" fill="#243044" opacity="0.85"></ellipse>';
    svg += '<text x="78" y="19" text-anchor="middle" fill="#8aa0b8" font-size="3.2">озеро</text>';

    (scenario.routes || []).forEach(function (route) {
      var a = byId[route.from];
      var b = byId[route.to];
      var known = state.knownNodes[route.revealWith] || state.knownNodes[route.to];
      svg += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' +
        (known ? "#8a6734" : "#3a342b") + '" stroke-width="1.2" stroke-dasharray="' +
        (route.returning ? "2 2" : "0") + '"></line>';
    });

    nodes.forEach(function (node) {
      var known = state.knownNodes[node.id];
      var here = node.id === currentNode;
      svg += '<circle cx="' + node.x + '" cy="' + node.y + '" r="' + (here ? 4.2 : 3.4) +
        '" fill="' + (known ? (here ? "#d4a15a" : "#7d9a62") : "#3a342b") + '"></circle>';
      svg += '<text x="' + node.x + '" y="' + (node.y + 8) + '" text-anchor="middle" fill="' +
        (known ? "#e8e0d2" : "#6d6458") + '" font-size="4">' +
        (known ? node.title : "неизвестно") + "</text>";
    });
    svg += "</svg>";
    return svg;
  }

  function flagChips(state) {
    var items = [
      ["knowsSafePath", "обход известен"],
      ["helpedEna", "Эне помогли"],
      ["cartFixed", "тележка на ходу"],
      ["movedSupplies", "часть груза укрыта"]
    ];
    var html = items.map(function (pair) {
      return '<span class="chip' + (state.flags[pair[0]] ? " on" : "") + '">' + pair[1] + "</span>";
    }).join("");
    html += '<span class="chip' + (state.flags.cargo !== "none" ? " on" : "") + '">груз: ' +
      ({ all: "весь", part: "часть", none: "нет" }[state.flags.cargo] || "нет") + "</span>";
    html += '<span class="chip">Эна: ' + ({
      unknown: "ещё не найдена",
      injured: "нога болит",
      supported: "может идти рядом",
      sheltered: "в укрытии",
      safe: "в безопасности"
    }[state.flags.enaCondition] || state.flags.enaCondition) + "</span>";
    if (state.keepsakes.length) {
      html += '<span class="chip on">мешочек: ' + state.keepsakes.map(function (k) { return k.name; }).join(", ") + "</span>";
    }
    return html;
  }

  root.KompleksUI = {
    escapeHtml: escapeHtml,
    formatCost: formatCost,
    highlightTerms: highlightTerms,
    renderMap: renderMap,
    flagChips: flagChips
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
