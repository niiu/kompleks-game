import { loadGameData } from "./load-data.mjs";

const { scenario, glossary } = loadGameData();
const errors = [];

function err(message) {
  errors.push(message);
}

function idsOf(list, kind) {
  const seen = new Set();
  for (const item of list || []) {
    if (!item || !item.id) err(kind + ": элемент без id");
    else if (seen.has(item.id)) err(kind + ": повтор id «" + item.id + "»");
    else seen.add(item.id);
  }
  return seen;
}

if (!scenario.meta || !scenario.meta.startEvent) err("meta.startEvent обязателен");
if (!scenario.meta.diary) err("meta.diary обязателен");

const nodeIds = idsOf(scenario.nodes, "nodes");
const eventIds = idsOf(scenario.events, "events");
const endingIds = idsOf(scenario.endings, "endings");

if (!eventIds.has(scenario.meta.startEvent)) {
  err("стартовое событие «" + scenario.meta.startEvent + "» не найдено");
}

for (const node of scenario.nodes || []) {
  if (typeof node.x !== "number" || typeof node.y !== "number") {
    err("узел " + node.id + ": нужны числовые x и y");
  }
  if (!node.title) err("узел " + node.id + ": нет title");
}

for (const route of scenario.routes || []) {
  if (!nodeIds.has(route.from) || !nodeIds.has(route.to)) {
    err("маршрут " + route.id + ": неизвестный узел");
  }
}

const choiceIds = new Set();
const graph = new Map();

for (const event of scenario.events || []) {
  if (!nodeIds.has(event.node)) err("событие " + event.id + ": неизвестный node «" + event.node + "»");
  if (!event.text) err("событие " + event.id + ": пустой text");
  if (!event.choices || event.choices.length < 1) {
    err("событие " + event.id + ": нет выборов — тупик");
  }
  if (event.choices && (event.choices.length < 2 || event.choices.length > 4)) {
    err("событие " + event.id + ": ожидается 2–4 выбора, сейчас " + event.choices.length);
  }
  const nexts = [];
  let alwaysOpen = false;
  for (const choice of event.choices || []) {
    if (!choice.id) err("событие " + event.id + ": выбор без id");
    else if (choiceIds.has(choice.id)) err("повтор choice.id «" + choice.id + "»");
    else choiceIds.add(choice.id);
    if (!choice.label) err("выбор " + choice.id + ": нет label");
    if (!choice.next && !choice.resolveEnding) {
      err("выбор " + choice.id + ": нет next и нет resolveEnding — тупик");
    }
    if (choice.next && endingIds.has(choice.next)) {
      err("выбор " + choice.id + ": next не должен указывать на концовку, используйте resolveEnding");
    } else if (choice.next && !eventIds.has(choice.next)) {
      err("выбор " + choice.id + ": next «" + choice.next + "» не существует");
    }
    if (choice.next) nexts.push(choice.next);
    if (choice.resolveEnding) nexts.push("__ending__");
    if (!choice.requires || choice.requires.length === 0) alwaysOpen = true;
    for (const clause of choice.requires || []) {
      checkClause(clause, "выбор " + choice.id);
    }
    for (const block of choice.effectsIf || []) {
      for (const clause of block.when || []) checkClause(clause, "effectsIf " + choice.id);
    }
  }
  if (!alwaysOpen) err("событие " + event.id + ": нет ни одного всегда доступного выбора");
  graph.set(event.id, nexts);
}

function checkClause(clause, where) {
  if (clause.anyChargeOrReserve != null) return;
  if (clause.flag || clause.resource) {
    const op = clause.op || "eq";
    const allowed = ["eq", "neq", "gt", "gte", "lt", "lte", "in", "truthy", "falsy"];
    if (!allowed.includes(op)) err(where + ": неизвестный оператор «" + op + "»");
    return;
  }
  err(where + ": условие без flag/resource/anyChargeOrReserve");
}

for (const ending of scenario.endings || []) {
  if (!ending.text) err("концовка " + ending.id + ": нет text");
  if (typeof ending.priority !== "number") err("концовка " + ending.id + ": нет priority");
  if (!ending.item || !ending.item.name) err("концовка " + ending.id + ": нет item.name");
  for (const clause of ending.conditions || []) checkClause(clause, "концовка " + ending.id);
}

for (const term of glossary.terms || []) {
  if (!term.id || !term.term || !term.short) err("словарь: термин без id/term/short");
}

function reachesEnding(start) {
  const seen = new Set();
  const stack = [start];
  while (stack.length) {
    const id = stack.pop();
    if (id === "__ending__" || endingIds.has(id)) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const next of graph.get(id) || []) stack.push(next);
  }
  return false;
}

const reachable = new Set();
const walk = [scenario.meta.startEvent];
while (walk.length) {
  const id = walk.pop();
  if (!id || reachable.has(id) || id === "__ending__" || endingIds.has(id)) continue;
  reachable.add(id);
  for (const next of graph.get(id) || []) walk.push(next);
}

for (const id of reachable) {
  if (!reachesEnding(id)) err("из события «" + id + "» нельзя дойти до концовки");
}

for (const id of eventIds) {
  if (!reachable.has(id)) err("событие «" + id + "» недостижимо из старта");
}

if (errors.length) {
  console.error("Проверка сценария не прошла:");
  for (const message of errors) console.error(" - " + message);
  process.exit(1);
}

console.log("Сценарий в порядке: " + eventIds.size + " событий, " + endingIds.size + " концовки, " + choiceIds.size + " выборов.");
