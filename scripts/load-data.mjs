import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function loadWindowScript(relPath) {
  const code = fs.readFileSync(path.join(root, relPath), "utf8");
  const context = { window: {}, console };
  vm.createContext(context);
  vm.runInContext(code, context, { filename: relPath });
  return context.window;
}

export function loadGameData() {
  const scenarioWindow = loadWindowScript("data/scenario.js");
  const glossaryWindow = loadWindowScript("data/glossary.js");
  if (!scenarioWindow.SCENARIO) throw new Error("data/scenario.js должен задать window.SCENARIO");
  if (!glossaryWindow.GLOSSARY) throw new Error("data/glossary.js должен задать window.GLOSSARY");
  return {
    root,
    scenario: scenarioWindow.SCENARIO,
    glossary: glossaryWindow.GLOSSARY
  };
}

export function loadEngine() {
  const code = fs.readFileSync(path.join(root, "js/engine.js"), "utf8");
  const module = { exports: {} };
  const context = { module, exports: module.exports, console, globalThis: {} };
  vm.createContext(context);
  vm.runInContext(code, context, { filename: "js/engine.js" });
  return module.exports;
}
