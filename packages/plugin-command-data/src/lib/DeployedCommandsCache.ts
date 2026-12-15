import type { ApplicationCommandRegistry } from "@wolfstar/http-framework";

type RESTGetAPIApplicationCommandsResult = Awaited<
  ReturnType<ApplicationCommandRegistry["fetchDeployed"]>
>;

export interface DeployedCommands {
  /**
   * The global commands Discord returned.
   */
  commands: RESTGetAPIApplicationCommandsResult;

  /**
   * When they were read from Discord, in milliseconds since the epoch.
   */
  fetchedAt: number;
}

/**
 * Reads the deployed commands from Discord and reuses the result for `ttl` milliseconds.
 *
 * Requests made while a read is in flight share it, whatever the `ttl`, so a burst of dashboard requests costs one
 * REST call. A failed read is neither cached nor shared with later requests: the next one tries again.
 */
export class DeployedCommandsCache {
  readonly #ttl: number;
  readonly #fetch: () => Promise<RESTGetAPIApplicationCommandsResult>;
  readonly #now: () => number;

  #current: DeployedCommands | null = null;
  #pending: Promise<DeployedCommands> | null = null;

  public constructor(
    ttl: number,
    fetch: () => Promise<RESTGetAPIApplicationCommandsResult>,
    now: () => number = Date.now,
  ) {
    this.#ttl = ttl;
    this.#fetch = fetch;
    this.#now = now;
  }

  public get(): Promise<DeployedCommands> {
    if (this.#current !== null && this.#now() - this.#current.fetchedAt < this.#ttl) {
      return Promise.resolve(this.#current);
    }

    if (this.#pending !== null) return this.#pending;

    const pending: Promise<DeployedCommands> = this.#read().finally(() => {
      if (this.#pending === pending) this.#pending = null;
    });
    this.#pending = pending;
    return pending;
  }

  async #read(): Promise<DeployedCommands> {
    const commands = await this.#fetch();
    const read = { commands, fetchedAt: this.#now() };
    if (this.#ttl > 0) this.#current = read;
    return read;
  }
}
