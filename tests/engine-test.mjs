import { loadGameData, loadEngine } from "../scripts/load-data.mjs";

const { scenario, glossary } = loadGameData();
const engine = loadEngine();
let failed = 0;

function assert(cond, message) {
  if (!cond) {
    failed += 1;
    console.error("FAIL: " + message);
  } else {
    console.log("OK: " + message);
  }
}

function play(ids) {
  const state = engine.createState(scenario);
  for (const id of ids) {
    const result = engine.choose(state, scenario, id);
    if (!result.ok) {
      throw new Error("выбор " + id + " не удался: " + result.error + " @ " + state.eventId);
    }
  }
  return state;
}

const start = engine.createState(scenario);
assert(start.hoursUsed === 0, "старт: часы не потрачены");
assert(start.charge === 100, "старт: полный заряд");
assert(start.eventId === "temple_start", "старт: храм");

const asked = play(["ask_path"]);
assert(asked.flags.knowsSafePath === true, "Лей открывает безопасный обход");
assert(asked.hoursUsed === 1, "объяснение дороги занимает 1 час");

const reserved = play(["take_reserve"]);
assert(reserved.reserve === 40, "запас даёт резерв 40");
assert(reserved.hoursUsed === 2, "проверка заряда занимает 2 часа");

const water = play(["depart_now", "path_water"]);
const dry = play(["depart_now", "path_dry"]);
assert(water.hoursUsed < dry.hoursUsed, "тропа у воды быстрее сухого склона");
assert(water.charge < dry.charge, "у воды заряд тратится сильнее");

const markedLocked = engine.createState(scenario);
engine.choose(markedLocked, scenario, "depart_now");
const markedChoice = engine.listChoices(markedLocked, scenario).find((c) => c.choice.id === "path_marked");
assert(markedChoice && !markedChoice.available, "отмеченная тропа закрыта без объяснения Лей");

const endingA = play([
  "ask_path", "depart_after_prep", "path_marked",
  "help_ena", "repair_cart_later", "face_weather",
  "return_now", "enter_temple"
]);
assert(endingA.endingId === "ending_a", "концовка А: вдвоём с грузом");
assert(endingA.keepsakes[0].id === "ruler_shard", "концовка А кладёт линейку в мешочек");
assert(endingA.flags.enaSafe && endingA.flags.cargo === "all", "А: Эна в безопасности и груз целиком");

const endingB = play([
  "depart_now", "path_dry", "help_ena", "face_weather",
  "return_now", "enter_temple"
]);
assert(endingB.endingId === "ending_b", "концовка Б: вдвоём без части груза");
assert(endingB.flags.cargo !== "all", "Б: груз не полный");

const endingC = play([
  "depart_now", "path_water", "help_ena", "face_weather",
  "wait_weather", "wait_morning"
]);
assert(endingC.endingId === "ending_c", "концовка В: переждали погоду");
assert(endingC.keepsakes[0].id === "web_bundle", "концовка В даёт узелок");

const ranked = engine.evaluateEnding({
  flags: { enaSafe: true, returned: true, cargo: "all", waited: false }
}, scenario);
assert(ranked.id === "ending_a", "приоритет: полный груз важнее общей концовки Б");

const low = engine.createState(scenario);
engine.choose(low, scenario, "depart_now");
engine.choose(low, scenario, "path_water");
engine.choose(low, scenario, "help_ena");
engine.choose(low, scenario, "face_weather");
low.charge = 4;
const weatherChoices = engine.listChoices(low, scenario);
const wait = weatherChoices.find((c) => c.choice.id === "wait_weather");
const ret = weatherChoices.find((c) => c.choice.id === "return_now");
assert(wait && wait.available, "при низком заряде ожидание в укрытии доступно");
assert(ret && !ret.available, "при низком заряде прямой возврат закрыт с причиной");

const text = engine.eventText(start, engine.findEvent(scenario, "temple_start"));
assert(text.indexOf("Сходишь встретить её?") !== -1, "правка реплики Лей на месте");
assert(text.indexOf("Пойдём её встретим") === -1, "старая реплика Лей не используется");

engine.unlockTermsInText(start, glossary, text);
assert(start.unlockedTerms.indexOf("stabilizator") !== -1, "словарь открывает стабилизатор из стартового текста");

if (failed) {
  console.error("Провалено проверок: " + failed);
  process.exit(1);
}
console.log("Все проверки движка прошли.");
