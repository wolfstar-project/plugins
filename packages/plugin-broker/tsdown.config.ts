import { defineConfig } from "tsdown";
import { createTsdownOptions } from "../../scripts/tsdown.config";

export default defineConfig(
  createTsdownOptions({
    attwEntrypoints: [".", "./plugin", "./module", "./http"],
    entry: ["src/index.ts", "src/plugin.ts", "src/module.ts", "src/http.ts"],
  }),
);
