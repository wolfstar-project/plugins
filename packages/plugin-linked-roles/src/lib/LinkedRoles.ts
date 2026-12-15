import {
  exchangeCode,
  getCurrentUser,
  putMetadataSchema,
  putRoleConnection,
  type RoleConnection,
} from "./discord.js";
import { StateSigner, type StateFailure } from "./state.js";
import { MetadataType, type LooseMetadataChecker, type MetadataDefinition } from "./types.js";

/**
 * The OAuth2 scopes of the flow: `identify` to know the user, `role_connections.write` to update their metadata.
 */
export const SCOPES = "identify role_connections.write";

export const MAX_METADATA_DEFINITIONS = 5;
const MAX_PLATFORM_NAME_LENGTH = 50;
const ISO_8601 = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?$/;
const KEY_PATTERN = /^[a-z0-9_]{1,50}$/;

export type LinkedRolesErrorCode =
  | "missing_parameter"
  | "invalid_state"
  | "invalid_metadata_value"
  | "checker_failed";

/**
 * A callback that was refused. `status` is the HTTP status to answer with; `reason` is safe to log.
 */
export class LinkedRolesError extends Error {
  public override readonly name = "LinkedRolesError";

  public constructor(
    public readonly code: LinkedRolesErrorCode,
    public readonly status: number,
    message: string,
    public readonly reason?: StateFailure,
    options?: ErrorOptions,
  ) {
    super(message, options);
  }
}

export interface ResolvedLinkedRolesOptions {
  /**
   * The public URL the API server is reachable at, including its `prefix`: the routes live below it.
   */
  baseUrl: string;
  clientSecret: string;
  stateSecret: string;
  stateTtl: number;
  metadata: readonly MetadataDefinition[];
  checkers: Readonly<Record<string, LooseMetadataChecker>>;
  platformName: string;
  deploySecret?: string;
  /**
   * Read when it is needed, as the client may not know its ID when the options are resolved.
   */
  applicationId: () => string;
  /**
   * Read when it is needed: a bot that never deploys needs no token here.
   */
  botToken: () => string | undefined;
}

/**
 * Publishes the metadata of the application and runs the OAuth2 flow that links a user's Discord account to it.
 *
 * @remarks
 * Tokens and codes live only for the length of a call: they are never stored or logged, and errors carry a status
 * and a Discord error code, not a body.
 */
export class LinkedRoles {
  public readonly metadata: readonly MetadataDefinition[];
  public readonly baseUrl: string;
  readonly #options: ResolvedLinkedRolesOptions;
  readonly #state: StateSigner;

  public constructor(options: ResolvedLinkedRolesOptions) {
    this.#options = options;
    if (!Number.isFinite(options.stateTtl) || options.stateTtl <= 0) {
      throw new RangeError("The linked roles stateTtl must be a positive number of milliseconds");
    }

    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.metadata = normalizeMetadata(options.metadata);
    this.#state = new StateSigner(options.stateSecret, options.stateTtl);

    const missing = this.metadata.filter(({ key }) => typeof options.checkers[key] !== "function");
    if (missing.length > 0) {
      throw new TypeError(
        `Missing linked roles checker for: ${missing.map(({ key }) => key).join(", ")}`,
      );
    }
  }

  /**
   * The URL to give as the Linked Roles Verification URL of the application.
   */
  public get verifyUrl(): string {
    return `${this.baseUrl}/linked-roles/verify-user`;
  }

  /**
   * The URL to add to the redirects of the application.
   */
  public get redirectUri(): string {
    return `${this.baseUrl}/linked-roles/callback`;
  }

  public get deploySecret(): string | undefined {
    return this.#options.deploySecret;
  }

  public get stateTtl(): number {
    return this.#options.stateTtl;
  }

  /**
   * Replaces the metadata fields of the application with the definitions. Run it once, and again when they change.
   */
  public async deploy(): Promise<void> {
    const token = this.#options.botToken();
    if (!token) {
      throw new TypeError(
        "No bot token was given: set `botToken` in the options, `ClientOptions.discordToken` or `DISCORD_TOKEN`",
      );
    }

    await putMetadataSchema(this.#options.applicationId(), token, this.metadata);
  }

  /**
   * Starts the flow: a fresh `state` and the Discord URL to send the user to.
   */
  public createAuthorizeUrl(): { url: string; state: string } {
    const state = this.#state.create();
    const url = new URL("https://discord.com/oauth2/authorize");
    url.search = new URLSearchParams({
      client_id: this.#options.applicationId(),
      redirect_uri: this.redirectUri,
      response_type: "code",
      scope: SCOPES,
      state,
      prompt: "consent",
    }).toString();

    return { url: url.toString(), state };
  }

  /**
   * Finishes the flow. The `state` and the `code` are checked before anything is sent to Discord.
   *
   * @param input The `code` and `state` of the callback, and the `state` kept in the cookie.
   * @returns The ID of the user whose metadata was updated.
   * @throws {LinkedRolesError} If the callback is refused before or while resolving the metadata.
   * @throws {DiscordApiError} If Discord refuses a call.
   */
  public async handleCallback(input: {
    code: string | null | undefined;
    state: string | null | undefined;
    cookieState: string | null | undefined;
  }): Promise<string> {
    if (!input.code || !input.state) {
      throw new LinkedRolesError(
        "missing_parameter",
        400,
        "The callback is missing its `code` or `state`",
      );
    }

    const verified = this.#state.verify(input.state, input.cookieState);
    if (!verified.ok) {
      throw new LinkedRolesError(
        "invalid_state",
        403,
        `The callback state was refused: ${verified.reason}`,
        verified.reason,
      );
    }

    const accessToken = await exchangeCode({
      clientId: this.#options.applicationId(),
      clientSecret: this.#options.clientSecret,
      code: input.code,
      redirectUri: this.redirectUri,
    });
    const user = await getCurrentUser(accessToken);

    const connection: RoleConnection = {
      platform_name: this.#options.platformName.slice(0, MAX_PLATFORM_NAME_LENGTH),
      platform_username: user.username,
      metadata: await this.#resolveMetadata(user.id),
    };
    await putRoleConnection(this.#options.applicationId(), accessToken, connection);

    return user.id;
  }

  async #resolveMetadata(userId: string): Promise<RoleConnection["metadata"]> {
    const values: RoleConnection["metadata"] = {};

    for (const { key, type } of this.metadata) {
      let value: unknown;
      try {
        value = await this.#options.checkers[key]!(userId);
      } catch (error) {
        throw new LinkedRolesError(
          "checker_failed",
          500,
          `The checker of "${key}" threw`,
          undefined,
          { cause: error },
        );
      }

      if (!isValidValue(type, value)) {
        throw new LinkedRolesError(
          "invalid_metadata_value",
          500,
          `The checker of "${key}" returned a value that does not match its type`,
        );
      }

      values[key] = value;
    }

    return values;
  }
}

function isValidValue(type: MetadataType, value: unknown): value is string | number | boolean {
  switch (type) {
    case MetadataType.BooleanEqual:
    case MetadataType.BooleanNotEqual:
      return typeof value === "boolean";
    case MetadataType.DatetimeLessThanOrEqual:
    case MetadataType.DatetimeGreaterThanOrEqual:
      return typeof value === "string" && ISO_8601.test(value) && !Number.isNaN(Date.parse(value));
    default:
      return typeof value === "number" && Number.isSafeInteger(value);
  }
}

/**
 * Checks the definitions against Discord's limits. A name or description that is too long is cut; a key that does not
 * fit is not, as cutting it would silently rename the field.
 */
function normalizeMetadata(definitions: readonly MetadataDefinition[]): MetadataDefinition[] {
  if (definitions.length > MAX_METADATA_DEFINITIONS) {
    throw new RangeError(`An application has at most ${MAX_METADATA_DEFINITIONS} metadata fields`);
  }

  const keys = new Set<string>();
  return definitions.map((definition) => {
    if (!KEY_PATTERN.test(definition.key)) {
      throw new TypeError(
        `The metadata key "${definition.key}" must be 1 to 50 characters of a-z, 0-9 or _`,
      );
    }
    if (keys.has(definition.key)) {
      throw new TypeError(`The metadata key "${definition.key}" is defined twice`);
    }
    keys.add(definition.key);

    return {
      key: definition.key,
      name: definition.name.slice(0, 100),
      description: definition.description.slice(0, 200),
      type: definition.type,
    };
  });
}
