import VersionInjector from "@redstardev/unplugin-version-injector/rolldown";
import { defineConfig } from "tsdown";
import { createTsdownOptions } from "../../scripts/tsdown.config";

export default defineConfig(
  createTsdownOptions({
    attwEntrypoints: [".", "./plugin", "./module"],
    entry: ["src/index.ts", "src/plugin.ts", "src/module.ts"],
    plugins: [VersionInjector()],
  }),
);
