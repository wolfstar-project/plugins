// Type-level test, checked by the root `typecheck` script through `tsconfig.consumption.json`: the checkers must
// cover every key of the metadata, with a value of the type of that key.
import {
  defineCheckers,
  defineMetadata,
  linkedRoles,
  MetadataType,
  type MetadataCheckers,
  type MetadataValues,
} from "../../src/index.js";

const metadata = defineMetadata([
  {
    key: "level",
    name: "Level",
    description: "Level",
    type: MetadataType.IntegerGreaterThanOrEqual,
  },
  { key: "premium", name: "Premium", description: "Premium", type: MetadataType.BooleanEqual },
  { key: "since", name: "Since", description: "Since", type: MetadataType.DatetimeLessThanOrEqual },
]);

export const values: MetadataValues<typeof metadata> = {
  level: 1,
  premium: true,
  since: "2020-01-01T00:00:00.000Z",
};

export const checkers: MetadataCheckers<typeof metadata> = {
  level: async () => 1,
  premium: () => true,
  since: () => new Date().toISOString(),
};

// @ts-expect-error -- `since` has no checker.
export const missing: MetadataCheckers<typeof metadata> = {
  level: () => 1,
  premium: () => true,
};

export const wrongType = defineCheckers(metadata, {
  level: () => 1,
  // @ts-expect-error -- `premium` is a boolean.
  premium: () => 1,
  since: () => "2020-01-01",
});

export const unknownKey = defineCheckers(metadata, {
  level: () => 1,
  premium: () => true,
  since: () => "",
  // @ts-expect-error -- `unknown` is not a key of the metadata.
  unknown: () => 1,
});

export const plugin = linkedRoles({
  baseUrl: "https://bot.example.com/api",
  metadata,
  checkers,
});

// @ts-expect-error -- `checkers` is required.
export const withoutCheckers = linkedRoles({ metadata });
