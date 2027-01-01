import { container } from "@sapphire/pieces";
import { beforeAll, describe, expect, test, vi } from "vitest";
import { InternationalizationHandler } from "../src/index";
import { watchLanguages } from "../src/hooks";

// i18next is one instance per process, so the handler built from resources has a file of its own.
const resources = {
  "en-US": {
    default: { default: "Missing {{key}}", greeting: "Hello, {{name, shout}}", only: "English" },
    "commands/ping": { success: "Pong!" },
  },
  "es-ES": { default: { greeting: "Hola, {{name, shout}}" } },
};

const missingDirectory = "/this/directory/does/not/exist";

beforeAll(async () => {
  container.i18n = new InternationalizationHandler({
    defaultLanguageDirectory: missingDirectory,
    defaultMissingKey: "default:default",
    formatters: [{ name: "shout", format: (value: string) => `${value.toUpperCase()}!` }],
    resources,
  });
  await container.i18n.init();
});

describe("resources", () => {
  test("GIVEN resources THEN every language and namespace is loaded without a directory", () => {
    expect(container.i18n.languagesLoaded).toBe(true);
    expect([...container.i18n.languages.keys()]).toEqual(["en-US", "es-ES"]);
    expect([...container.i18n.namespaces].toSorted()).toEqual(["commands/ping", "default"]);
  });

  test("GIVEN a nested namespace THEN its keys are translated", () => {
    expect(container.i18n.format("en-US", "commands/ping:success")).toBe("Pong!");
  });

  test("GIVEN a formatter THEN it applies to the resources", () => {
    expect(container.i18n.format("es-ES", "default:greeting", { name: "ana" })).toBe("Hola, ANA!");
  });

  test("GIVEN a key the language lacks THEN it falls back to the default language", () => {
    expect(container.i18n.format("es-ES", "default:only")).toBe("English");
  });

  test("GIVEN an unknown key THEN the missing key text is used", () => {
    expect(container.i18n.format("en-US", "default:nope")).toBe("Missing default:nope");
  });

  test("GIVEN HMR enabled THEN nothing is watched", () => {
    const options = { i18n: { resources, hmr: { enabled: true } } };
    expect(watchLanguages(options as never)).toBeNull();
  });

  test("GIVEN a reload THEN it reads no directory and the texts stay", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await container.i18n.reloadResources();

    expect(error).not.toHaveBeenCalled();
    expect(container.i18n.format("en-US", "commands/ping:success")).toBe("Pong!");
    error.mockRestore();
  });
});
