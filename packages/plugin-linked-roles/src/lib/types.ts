/**
 * Discord's `ApplicationRoleConnectionMetadataType`: how a metadata value is compared with the value a guild
 * configures on a linked role.
 */
export const MetadataType = {
  IntegerLessThanOrEqual: 1,
  IntegerGreaterThanOrEqual: 2,
  IntegerEqual: 3,
  IntegerNotEqual: 4,
  DatetimeLessThanOrEqual: 5,
  DatetimeGreaterThanOrEqual: 6,
  BooleanEqual: 7,
  BooleanNotEqual: 8,
} as const;

export type MetadataType = (typeof MetadataType)[keyof typeof MetadataType];

type IntegerMetadataType =
  | typeof MetadataType.IntegerLessThanOrEqual
  | typeof MetadataType.IntegerGreaterThanOrEqual
  | typeof MetadataType.IntegerEqual
  | typeof MetadataType.IntegerNotEqual;
type DatetimeMetadataType =
  | typeof MetadataType.DatetimeLessThanOrEqual
  | typeof MetadataType.DatetimeGreaterThanOrEqual;
type BooleanMetadataType = typeof MetadataType.BooleanEqual | typeof MetadataType.BooleanNotEqual;

export type Awaitable<T> = T | PromiseLike<T>;

/**
 * One metadata field of the application, as shown in the Linked Roles settings of a guild.
 */
export interface MetadataDefinition {
  /**
   * The key of the field, 1 to 50 characters of `a-z`, `0-9` or `_`.
   */
  key: string;
  /**
   * The display name, truncated to 100 characters.
   */
  name: string;
  /**
   * The description, truncated to 200 characters.
   */
  description: string;
  type: MetadataType;
}

/**
 * The value a checker returns for a {@link MetadataType}: a `boolean` for the boolean types, a safe integer for the
 * integer ones and an ISO 8601 `string` for the datetime ones.
 */
export type MetadataValue<T extends MetadataType> = T extends BooleanMetadataType
  ? boolean
  : T extends DatetimeMetadataType
    ? string
    : T extends IntegerMetadataType
      ? number
      : never;

export type MetadataKeys<M extends readonly MetadataDefinition[]> = M[number]["key"];

/**
 * Maps every key of the definitions to the type of its value.
 */
export type MetadataValues<M extends readonly MetadataDefinition[]> = {
  [D in M[number] as D["key"]]: MetadataValue<D["type"]>;
};

/**
 * Maps every key of the definitions to a function resolving the value of that key for a Discord user. A key without a
 * checker does not compile.
 */
export type MetadataCheckers<M extends readonly MetadataDefinition[]> = {
  [K in keyof MetadataValues<M>]: (userId: string) => Awaitable<MetadataValues<M>[K]>;
};

/**
 * A checker whose key is only known at runtime, as when the definitions come from `stars.config`.
 */
export type LooseMetadataChecker = (userId: string) => Awaitable<unknown>;

/**
 * Declares the metadata of the application. It is an identity function that keeps the keys and types literal, so
 * {@link MetadataCheckers} can require a checker per key.
 *
 * @example
 * ```ts
 * const metadata = defineMetadata([
 *   { key: 'level', name: 'Level', description: 'Level at least', type: MetadataType.IntegerGreaterThanOrEqual },
 *   { key: 'premium', name: 'Premium', description: 'Is premium', type: MetadataType.BooleanEqual }
 * ]);
 * ```
 */
export function defineMetadata<const M extends readonly MetadataDefinition[]>(definitions: M): M {
  return definitions;
}

/**
 * Types the checkers against the definitions, so a missing key or a value of the wrong type does not compile. It is
 * meant for checkers given outside the options of {@link linkedRoles}, such as `ClientOptions.linkedRoles`.
 */
export function defineCheckers<const M extends readonly MetadataDefinition[]>(
  // oxlint-disable-next-line no-unused-vars -- Only there to infer `M`.
  _definitions: M,
  checkers: MetadataCheckers<M>,
): MetadataCheckers<M> {
  return checkers;
}
