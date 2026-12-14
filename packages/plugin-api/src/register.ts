import {
  Client,
  Plugin,
  postInitialization,
  postListen,
  type ClientOptions,
} from "@wolfstar/http-framework";
import * as framework from "@wolfstar/http-framework";
import "./index";
import { connectApi, installApi } from "./hooks";

/**
 * Registers a standalone `Server` for auxiliary REST routes (health checks, dashboards,
 * webhooks from other services, etc), independent from the Discord interactions webhook server.
 *
 * Activate by importing the side-effecting entrypoint before creating the client:
 *
 * ```ts
 * import '@wolfstar/plugin-api/register';
 * ```
 */
export class Api extends Plugin {
  public static [postInitialization](this: Client, options: ClientOptions): void {
    installApi(options);
  }

  public static async [postListen](this: Client, options: ClientOptions): Promise<void> {
    await connectApi(options);
  }
}

// Object plugins exist since @wolfstar/http-framework 6.1.0, while the peer range still accepts older versions,
// where only the hook registration methods are available.
if ("definePlugin" in framework) {
  Client.use({
    name: "WolfStar-Api",
    postInitialization: (client, options) => Api[postInitialization].call(client, options),
    postListen: (client, options) => Api[postListen].call(client, options),
  });
} else {
  Client.plugins
    .registerPostInitializationHook(Api[postInitialization], "WolfStar-Api-PostInitialization")
    .registerPostListenHook(Api[postListen], "WolfStar-Api-PostListen");
}
