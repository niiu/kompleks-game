(function () {
  "use strict";

  var scenario = window.SCENARIO;
  var glossary = window.GLOSSARY;
  var engine = window.KompleksEngine;
  var ui = window.KompleksUI;
  var saveKey = scenario.meta.saveKey;
  var saveAvailable = true;
  var state = load() || engine.createState(scenario);
  if (state.endingId) {
    if (!engine.findEnding(scenario, state.endingId)) state = engine.createState(scenario);
  } else if (!engine.findEvent(scenario, state.eventId)) {
    state = engine.createState(scenario);
  }

  var els = {
    clock: document.getElementById("clock"),
    clockBar: document.getElementById("clock-bar"),
    charge: document.getElementById("charge"),
    chargeBar: document.getElementById("charge-bar"),
    reserve: document.getElementById("reserve"),
    reserveBar: document.getElementById("reserve-bar"),
    field: document.getElementById("field"),
    map: document.getElementById("map"),
    flags: document.getElementById("flags"),
    play: document.getElementById("play-panel"),
    title: document.getElementById("event-title"),
    text: document.getElementById("event-text"),
    choices: document.getElementById("choices"),
    ending: document.getElementById("ending-panel"),
    endingTitle: document.getElementById("ending-title"),
    endingText: document.getElementById("ending-text"),
    endingItem: document.getElementById("ending-item"),
    endingDiary: document.getElementById("ending-diary"),
    glossaryPanel: document.getElementById("glossary-panel"),
    glossaryList: document.getElementById("glossary-list"),
    glossaryEmpty: document.getElementById("glossary-empty"),
    tooltip: document.getElementById("tooltip"),
    saveNote: document.getElementById("save-note")
  };

  function isUsableSave(value) {
    return Boolean(
      value &&
      typeof value === "object" &&
      typeof value.eventId === "string" &&
      typeof value.hoursUsed === "number" &&
      typeof value.charge === "number" &&
      value.flags &&
      typeof value.flags === "object" &&
      value.knownNodes &&
      Array.isArray(value.unlockedTerms) &&
      Array.isArray(value.keepsakes) &&
      Array.isArray(value.history)
    );
  }

  function load() {
    try {
      var raw = localStorage.getItem(saveKey);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!isUsableSave(parsed)) return null;
      if (typeof parsed.fieldBump !== "number") parsed.fieldBump = 0;
      if (typeof parsed.reserve !== "number") parsed.reserve = 0;
      return parsed;
    } catch (err) {
      return null;
    }
  }

  function save() {
    try {
      localStorage.setItem(saveKey, JSON.stringify(state));
      saveAvailable = true;
    } catch (err) {
      saveAvailable = false;
    }
  }

  function clearSave() {
    try {
      localStorage.removeItem(saveKey);
      saveAvailable = true;
    } catch (err) {
      saveAvailable = false;
    }
  }

  function termById(id) {
    for (var i = 0; i < glossary.terms.length; i++) {
      if (glossary.terms[i].id === id) return glossary.terms[i];
    }
    return null;
  }

  function bindTerms(root) {
    root.querySelectorAll(".term").forEach(function (btn) {
      btn.addEventListener("click", function (ev) {
        var term = termById(btn.getAttribute("data-term"));
        if (!term) return;
        els.tooltip.textContent = term.term + " — " + term.short;
        els.tooltip.classList.remove("hidden");
        var x = Math.min(ev.clientX + 8, window.innerWidth - 24);
        var y = Math.min(ev.clientY + 12, window.innerHeight - 24);
        els.tooltip.style.left = x + "px";
        els.tooltip.style.top = y + "px";
      });
    });
  }

  function renderGlossary() {
    els.glossaryList.innerHTML = "";
    var unlocked = glossary.terms.filter(function (term) {
      return state.unlockedTerms.indexOf(term.id) !== -1;
    });
    els.glossaryEmpty.classList.toggle("hidden", unlocked.length > 0);
    unlocked.forEach(function (term) {
      var li = document.createElement("li");
      li.innerHTML = "<strong>" + ui.escapeHtml(term.term) + "</strong><p>" + ui.escapeHtml(term.short) + "</p>";
      els.glossaryList.appendChild(li);
    });
  }

  function render() {
    engine.computeField(state, scenario);
    els.clock.textContent = "Прошло " + state.hoursUsed + " из " + scenario.meta.solHours;
    els.clockBar.style.width = (state.hoursUsed / scenario.meta.solHours * 100) + "%";
    if (els.saveNote) {
      els.saveNote.classList.toggle("hidden", saveAvailable);
    }
    els.charge.textContent = String(state.charge);
    els.chargeBar.style.width = state.charge + "%";
    els.reserve.textContent = String(state.reserve);
    els.reserveBar.style.width = (state.reserve / scenario.meta.maxReserve * 100) + "%";
    els.field.textContent = state.fieldLabel;
    els.map.innerHTML = ui.renderMap(scenario, state);
    els.flags.innerHTML = ui.flagChips(state);

    if (state.endingId) {
      var ending = engine.findEnding(scenario, state.endingId);
      if (!ending) {
        state = engine.createState(scenario);
        render();
        return;
      }
      els.play.classList.add("hidden");
      els.ending.classList.remove("hidden");
      els.endingTitle.textContent = ending.title;
      engine.unlockTermsInText(state, glossary, ending.text + " " + scenario.meta.diary);
      els.endingText.innerHTML = ui.highlightTerms(ending.text, glossary, state.unlockedTerms, true);
      els.endingItem.innerHTML = "<strong>Мешочек Ивэй:</strong> " + ui.escapeHtml(ending.item.name) +
        "<br>" + ui.escapeHtml(ending.item.note);
      els.endingDiary.textContent = scenario.meta.diary;
      bindTerms(els.ending);
    } else {
      var event = engine.findEvent(scenario, state.eventId);
      if (!event) {
        state = engine.createState(scenario);
        render();
        return;
      }
      var text = engine.eventText(state, event);
      engine.unlockTermsInText(state, glossary, text);
      els.play.classList.remove("hidden");
      els.ending.classList.add("hidden");
      els.title.textContent = event.title;
      els.text.innerHTML = ui.highlightTerms(text, glossary, state.unlockedTerms, true);
      els.choices.innerHTML = "";
      engine.listChoices(state, scenario).forEach(function (entry) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice";
        btn.disabled = !entry.available;
        btn.setAttribute("data-choice", entry.choice.id);
        var html = '<span class="label">' + ui.escapeHtml(entry.choice.label) + "</span>";
        html += '<span class="cost">' + ui.escapeHtml(ui.formatCost(entry.preview));
        if (entry.choice.hint) html += " · " + ui.escapeHtml(entry.choice.hint);
        if (entry.available && entry.preview.hitsZero) {
          html += " · заряд уйдёт до нуля, это безопасный выход";
        }
        html += "</span>";
        if (!entry.available) {
          html += '<span class="reason">' + ui.escapeHtml(entry.reasons.join(". ")) + "</span>";
        }
        btn.innerHTML = html;
        btn.addEventListener("click", function () {
          var result = engine.choose(state, scenario, entry.choice.id);
          if (!result.ok) return;
          save();
          render();
        });
        els.choices.appendChild(btn);
      });
      bindTerms(els.play);
    }

    renderGlossary();
    save();
  }

  document.getElementById("btn-restart").addEventListener("click", function () {
    clearSave();
    state = engine.createState(scenario);
    render();
  });

  document.getElementById("btn-glossary").addEventListener("click", function () {
    els.glossaryPanel.classList.toggle("hidden");
  });

  document.addEventListener("click", function (ev) {
    if (!ev.target.classList.contains("term")) els.tooltip.classList.add("hidden");
  });

  if (state.unlockedTerms.indexOf("sol") === -1) state.unlockedTerms.push("sol");
  render();
})();
