import VersionInjector from "@redstardev/unplugin-version-injector/rolldown";
import { defineConfig } from "tsdown";
import { createTsdownOptions } from "../../scripts/tsdown.config";

export default defineConfig(
  createTsdownOptions({
    attwEntrypoints: [".", "./plugin"],
    entry: ["src/index.ts", "src/plugin.ts"],
    plugins: [VersionInjector()],
  }),
);
