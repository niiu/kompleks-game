(function (root) {
  "use strict";

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function getPath(state, kind, key) {
    if (kind === "flag") return state.flags[key];
    if (kind === "resource") return state[key];
    return undefined;
  }

  function compare(left, op, right) {
    switch (op) {
      case "eq": return left === right;
      case "neq": return left !== right;
      case "gt": return left > right;
      case "gte": return left >= right;
      case "lt": return left < right;
      case "lte": return left <= right;
      case "in": return Array.isArray(right) && right.indexOf(left) !== -1;
      case "truthy": return Boolean(left);
      case "falsy": return !left;
      default: return false;
    }
  }

  function fieldLabel(strength) {
    if (strength >= 3) return "высокое";
    if (strength === 2) return "растёт";
    return "низкое";
  }

  function isWordChar(ch) {
    return /[A-Za-zА-Яа-яЁё]/.test(ch);
  }

  function formOccurs(text, form) {
    var source = String(text);
    var from = 0;
    while (from < source.length) {
      var idx = source.indexOf(form, from);
      if (idx === -1) return false;
      var before = idx === 0 ? " " : source.charAt(idx - 1);
      var after = idx + form.length >= source.length ? " " : source.charAt(idx + form.length);
      if (!isWordChar(before) && !isWordChar(after)) return true;
      from = idx + form.length;
    }
    return false;
  }

  function termOccurs(text, term) {
    var forms = (term.forms || [term.term]).slice().sort(function (a, b) {
      return b.length - a.length;
    });
    for (var i = 0; i < forms.length; i++) {
      if (formOccurs(text, forms[i])) return true;
    }
    return false;
  }

  function computeField(state, scenario) {
    var weather = state.flags.weatherArrived;
    var hours = state.hoursUsed;
    var field = 1;
    if (hours >= 6) field = 2;
    if (hours >= 12) field = 3;
    if (weather) field = Math.max(field, 2);
    if (weather && hours >= 10) field = 3;
    if (state.flags.tookDrySlope && !weather) field = Math.min(3, field);
    field = Math.min(3, field + (state.fieldBump || 0));
    state.fieldStrength = field;
    state.fieldLabel = fieldLabel(field);
    state.hoursLeft = Math.max(0, scenario.meta.solHours - state.hoursUsed);
    state.clockHour = Math.min(scenario.meta.solHours, (scenario.meta.startHour || 0) + state.hoursUsed);
  }

  function moveCost(state, scenario, move) {
    if (!move) return 0;
    var water = move.water ? scenario.meta.waterFactor : 1;
    return Math.ceil((move.baseCharge || 0) * state.fieldStrength * water);
  }

  function createState(scenario) {
    var meta = scenario.meta;
    var known = {};
    scenario.nodes.forEach(function (node) {
      known[node.id] = Boolean(node.startKnown);
    });
    var state = {
      eventId: meta.startEvent,
      hoursUsed: 0,
      hoursLeft: meta.solHours,
      clockHour: meta.startHour,
      charge: meta.startCharge,
      reserve: 0,
      fieldStrength: 1,
      fieldBump: 0,
      fieldLabel: "низкое",
      flags: {
        knowsSafePath: false,
        askedPath: false,
        tookReserve: false,
        helpedEna: false,
        cartFixed: false,
        movedSupplies: false,
        cargo: "none",
        enaCondition: "unknown",
        waited: false,
        weatherArrived: false,
        returned: false,
        enaSafe: false,
        visitedStorehouse: false,
        departed: false,
        tookDrySlope: false,
        contactedTemple: false,
        currentNodeTemple: false,
        checkedShelter: false
      },
      knownNodes: known,
      keepsakes: [],
      unlockedTerms: [],
      endingId: null,
      history: []
    };
    computeField(state, scenario);
    return state;
  }

  function findEvent(scenario, id) {
    for (var i = 0; i < scenario.events.length; i++) {
      if (scenario.events[i].id === id) return scenario.events[i];
    }
    return null;
  }

  function findEnding(scenario, id) {
    for (var i = 0; i < scenario.endings.length; i++) {
      if (scenario.endings[i].id === id) return scenario.endings[i];
    }
    return null;
  }

  function checkClause(state, clause) {
    if (!clause) return { ok: true };
    if (clause.anyChargeOrReserve != null) {
      var pool = state.charge + state.reserve;
      if (pool < clause.anyChargeOrReserve) {
        return { ok: false, reason: clause.reason || "Мало заряда и резерва" };
      }
      return { ok: true };
    }
    if (clause.affordMove) {
      return { ok: true };
    }
    var left;
    if (clause.flag) left = getPath(state, "flag", clause.flag);
    else if (clause.resource) left = getPath(state, "resource", clause.resource);
    else return { ok: true };
    var op = clause.op || "eq";
    var right = clause.value;
    if (!compare(left, op, right)) {
      return { ok: false, reason: clause.reason || "Сейчас это недоступно" };
    }
    return { ok: true };
  }

  function evaluateRequires(state, requires) {
    var reasons = [];
    (requires || []).forEach(function (clause) {
      var result = checkClause(state, clause);
      if (!result.ok) reasons.push(result.reason);
    });
    return { ok: reasons.length === 0, reasons: reasons };
  }

  function eventText(state, event) {
    var text = event.text;
    (event.variants || []).forEach(function (variant) {
      if (evaluateRequires(state, variant.when).ok) text = variant.text;
    });
    return text;
  }

  function applyPreviewEffects(state, scenario, effects, preview, reserveLeft) {
    if (!effects) return reserveLeft;
    if (effects.hours) preview.hours += effects.hours;
    if (effects.charge) preview.charge += effects.charge;
    if (effects.reserve) {
      preview.reserve += effects.reserve;
      reserveLeft = Math.min(scenario.meta.maxReserve, Math.max(0, reserveLeft + effects.reserve));
    }
    if (effects.reserveSpend) {
      var fromReserve = Math.min(reserveLeft, effects.reserveSpend);
      preview.reserve -= fromReserve;
      reserveLeft -= fromReserve;
      preview.charge -= (effects.reserveSpend - fromReserve);
    }
    if (effects.move) preview.charge -= moveCost(state, scenario, effects.move);
    if (effects.transferReserve) {
      var space = scenario.meta.maxCharge - (state.charge + preview.charge);
      var moved = Math.min(Math.max(0, space), reserveLeft);
      preview.charge += moved;
      preview.reserve -= moved;
      reserveLeft -= moved;
    }
    return reserveLeft;
  }

  function previewChoice(state, scenario, choice) {
    var preview = { hours: 0, charge: 0, reserve: 0 };
    var reserveLeft = state.reserve;
    reserveLeft = applyPreviewEffects(state, scenario, choice.effects, preview, reserveLeft);
    (choice.effectsIf || []).forEach(function (block) {
      if (!evaluateRequires(state, block.when).ok) return;
      reserveLeft = applyPreviewEffects(state, scenario, block.effects, preview, reserveLeft);
    });
    preview.chargeAfter = Math.max(0, state.charge + preview.charge);
    preview.hitsZero = state.charge + preview.charge <= 0;
    return preview;
  }

  function applyEffects(state, scenario, effects) {
    if (!effects) return;
    if (effects.hours) {
      state.hoursUsed = Math.min(scenario.meta.solHours, state.hoursUsed + effects.hours);
    }
    if (effects.charge) {
      state.charge += effects.charge;
    }
    if (effects.reserve) {
      state.reserve = Math.min(scenario.meta.maxReserve, Math.max(0, state.reserve + effects.reserve));
    }
    if (effects.reserveSpend) {
      var spend = Math.min(state.reserve, effects.reserveSpend);
      state.reserve -= spend;
      if (spend < effects.reserveSpend) {
        state.charge -= (effects.reserveSpend - spend);
      }
    }
    if (effects.move) {
      state.charge -= moveCost(state, scenario, effects.move);
    }
    if (effects.transferReserve) {
      var space = scenario.meta.maxCharge - state.charge;
      var moved = Math.min(space, state.reserve);
      state.charge += moved;
      state.reserve -= moved;
    }
    if (effects.fieldBump) {
      state.fieldBump = (state.fieldBump || 0) + effects.fieldBump;
    }
    if (effects.set) {
      Object.keys(effects.set).forEach(function (key) {
        state.flags[key] = effects.set[key];
      });
    }
    if (effects.reveal) {
      effects.reveal.forEach(function (nodeId) {
        state.knownNodes[nodeId] = true;
      });
    }
    state.charge = Math.max(0, Math.min(scenario.meta.maxCharge, state.charge));
    computeField(state, scenario);
  }

  function applyChoiceEffects(state, scenario, choice) {
    applyEffects(state, scenario, choice.effects);
    (choice.effectsIf || []).forEach(function (block) {
      if (evaluateRequires(state, block.when).ok) applyEffects(state, scenario, block.effects);
    });
  }

  function evaluateEnding(state, scenario) {
    var ranked = scenario.endings.slice().sort(function (a, b) {
      return a.priority - b.priority;
    });
    for (var i = 0; i < ranked.length; i++) {
      if (evaluateRequires(state, ranked[i].conditions).ok) return ranked[i];
    }
    return null;
  }

  function forceSafety(state, scenario) {
    if (state.endingId) return;
    if (state.hoursUsed >= scenario.meta.solHours && !state.flags.returned) {
      state.flags.waited = true;
      state.flags.enaSafe = true;
      state.flags.enaCondition = "safe";
      var ending = evaluateEnding(state, scenario);
      if (ending) finishEnding(state, ending);
      return;
    }
    if (state.charge <= 0 && !state.flags.returned) {
      state.charge = 1;
      if (state.eventId !== "wait_shelter" && state.flags.visitedStorehouse) {
        state.eventId = "wait_shelter";
        state.flags.waited = true;
        state.flags.enaSafe = true;
        state.flags.contactedTemple = true;
      }
    }
  }

  function finishEnding(state, ending) {
    state.endingId = ending.id;
    if (ending.item && !state.keepsakes.some(function (item) { return item.id === ending.item.id; })) {
      state.keepsakes.push(clone(ending.item));
    }
  }

  function listChoices(state, scenario) {
    var event = findEvent(scenario, state.eventId);
    if (!event) return [];
    return (event.choices || []).map(function (choice) {
      var req = evaluateRequires(state, choice.requires);
      var preview = previewChoice(state, scenario, choice);
      var reasons = req.reasons.slice();
      if (preview.hours > 0 && preview.hours > state.hoursLeft && choice.id !== "wait_weather" && choice.id !== "wait_morning" && choice.id !== "trail_wait_help") {
        reasons.push("До конца сола осталось меньше часов, чем нужно");
      }
      var drain = preview.charge < 0 ? -preview.charge : 0;
      if (drain > state.charge && choice.id !== "wait_weather" && choice.id !== "wait_morning" && choice.id !== "trail_wait_help" && choice.id !== "spend_reserve") {
        reasons.push("Не хватит заряда стабилизатора");
      }
      return {
        choice: choice,
        available: reasons.length === 0,
        reasons: reasons,
        preview: preview
      };
    });
  }

  function choose(state, scenario, choiceId) {
    if (state.endingId) return { ok: false, error: "Глава уже закончена" };
    var event = findEvent(scenario, state.eventId);
    if (!event) return { ok: false, error: "Нет текущего события" };
    var listed = listChoices(state, scenario);
    var entry = null;
    for (var i = 0; i < listed.length; i++) {
      if (listed[i].choice.id === choiceId) entry = listed[i];
    }
    if (!entry) return { ok: false, error: "Нет такого выбора" };
    if (!entry.available) return { ok: false, error: entry.reasons.join("; ") };

    applyChoiceEffects(state, scenario, entry.choice);
    state.history.push({ eventId: event.id, choiceId: choiceId });

    if (entry.choice.resolveEnding) {
      forceSafety(state, scenario);
      var ending = evaluateEnding(state, scenario);
      if (!ending) return { ok: false, error: "Концовка не сложилась" };
      finishEnding(state, ending);
      return { ok: true, state: state, ending: ending };
    }

    if (entry.choice.next) {
      var namedEnding = findEnding(scenario, entry.choice.next);
      if (namedEnding) {
        forceSafety(state, scenario);
        var resolved = evaluateEnding(state, scenario) || namedEnding;
        finishEnding(state, resolved);
        return { ok: true, state: state, ending: resolved };
      }
      state.eventId = entry.choice.next;
    }
    var nextEvent = findEvent(scenario, state.eventId);
    if (nextEvent && nextEvent.node) state.knownNodes[nextEvent.node] = true;
    forceSafety(state, scenario);
    return { ok: true, state: state, event: findEvent(scenario, state.eventId) };
  }

  function unlockTermsInText(state, glossary, text) {
    var unlocked = [];
    (glossary.terms || []).forEach(function (term) {
      if (state.unlockedTerms.indexOf(term.id) !== -1) return;
      if (termOccurs(text, term)) {
        state.unlockedTerms.push(term.id);
        unlocked.push(term.id);
      }
    });
    return unlocked;
  }

  var api = {
    clone: clone,
    createState: createState,
    findEvent: findEvent,
    findEnding: findEnding,
    evaluateRequires: evaluateRequires,
    eventText: eventText,
    previewChoice: previewChoice,
    moveCost: moveCost,
    listChoices: listChoices,
    choose: choose,
    evaluateEnding: evaluateEnding,
    unlockTermsInText: unlockTermsInText,
    computeField: computeField,
    fieldLabel: fieldLabel,
    formOccurs: formOccurs,
    termOccurs: termOccurs,
    isWordChar: isWordChar
  };

  root.KompleksEngine = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
