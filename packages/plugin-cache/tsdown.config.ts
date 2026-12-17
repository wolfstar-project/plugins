import { defineConfig } from "tsdown";
import { createTsdownOptions } from "../../scripts/tsdown.config";

export default defineConfig(
  createTsdownOptions({
    attwEntrypoints: [".", "./msgpack", "./module"],
    entry: ["src/index.ts", "src/msgpack.ts", "src/module.ts"],
  }),
);
