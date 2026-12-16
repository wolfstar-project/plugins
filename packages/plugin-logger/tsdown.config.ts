import { defineConfig } from "tsdown";
import { createTsdownOptions } from "../../scripts/tsdown.config";

export default defineConfig(
  createTsdownOptions({
    attwEntrypoints: [
      ".",
      "./plugin",
      "./module",
      "./consola",
      "./evlog",
      "./evlog/plugin",
      "./winston",
    ],
    entry: [
      "src/index.ts",
      "src/plugin.ts",
      "src/module.ts",
      "src/consola.ts",
      "src/evlog.ts",
      "src/evlog-plugin.ts",
      "src/winston.ts",
    ],
  }),
);
