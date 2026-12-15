import { container } from "@wolfstar/http-framework";
import { Route } from "@wolfstar/plugin-api";
import type { Authorizer } from "./auth.js";
import type { DeployedCommandsCache } from "./DeployedCommandsCache.js";
import { toRestFailure } from "./errors.js";

export interface CommandDataRoutesContext {
  /**
   * The path of the local route, without the `plugin-api` prefix. The deployed one is `<route>/deployed`.
   */
  route: string;

  /**
   * `null` when authentication is disabled.
   */
  authorize: Authorizer | null;

  deployed: DeployedCommandsCache;
}

/**
 * The route pieces the plugin loads. They are classes made per plugin instance because a route piece is constructed
 * by the store, which gives it no way to receive the plugin's options.
 */
export function createCommandDataRoutes(
  context: CommandDataRoutesContext,
): { name: string; piece: new (loaderContext: Route.LoaderContext) => Route }[] {
  const { route, authorize, deployed } = context;

  const create = (path: string, respond: (response: Route.Response) => unknown) =>
    class CommandDataRoute extends Route {
      public constructor(loaderContext: Route.LoaderContext) {
        super(loaderContext, { route: path, methods: ["GET"] });
      }

      public override async run(request: Route.Request, response: Route.Response): Promise<void> {
        // Neither view is meant to be stored by a browser or a proxy: both are bot-wide, and the deployed one
        // changes whenever the bot is redeployed.
        response.setHeader("Cache-Control", "no-store");

        // Before any registry or Discord access, so a request that is refused never reaches either.
        if (authorize !== null) {
          const result = await authorize(request);
          if (result === "unauthenticated") {
            response.setHeader("WWW-Authenticate", "Bearer");
            return response.unauthorized();
          }
          if (result === "forbidden") return response.forbidden();
        }

        await respond(response);
      }
    };

  return [
    {
      name: "CommandDataLocal",
      piece: create(route, (response) =>
        response.ok(container.applicationCommandRegistry.toJSON()),
      ),
    },
    {
      name: "CommandDataDeployed",
      piece: create(`${route}/deployed`, async (response) => {
        try {
          const { commands, fetchedAt } = await deployed.get();
          response.setHeader("X-Fetched-At", new Date(fetchedAt).toISOString());
          response.ok(commands);
        } catch (error) {
          container.logger.error(
            "[plugin-command-data] Failed to read the deployed commands:",
            error,
          );

          const failure = toRestFailure(error);
          if (failure.retryAfter !== undefined) {
            response.setHeader("Retry-After", String(failure.retryAfter));
          }
          response.error(failure.status, failure.message);
        }
      }),
    },
  ];
}
