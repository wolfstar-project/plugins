import { Client, Plugin, postInitialization, type ClientOptions } from "@wolfstar/http-framework";
import * as framework from "@wolfstar/http-framework";
import "./index.js";
import { installSubcommandsStrategy } from "./hooks.js";

/**
 * Installs the advanced subcommands loader strategy so modular child command
 * classes are wired onto their parent chat-input commands after load.
 *
 * Activate by importing the side-effecting entrypoint before creating the client:
 *
 * ```ts
 * import '@wolfstar/plugin-subcommands-advanced/register';
 * ```
 */
export class SubcommandsAdvancedPlugin extends Plugin {
  public static [postInitialization](this: Client, _options: ClientOptions): void {
    installSubcommandsStrategy();
  }
}

// Object plugins exist since @wolfstar/http-framework 6.1.0, while the peer range still accepts older versions,
// where only the hook registration methods are available.
if ("definePlugin" in framework) {
  Client.use({
    name: "WolfStar-SubcommandsAdvanced",
    postInitialization: (client, options) =>
      SubcommandsAdvancedPlugin[postInitialization]!.call(client, options),
  });
} else {
  Client.plugins.registerPostInitializationHook(
    SubcommandsAdvancedPlugin[postInitialization]!,
    "WolfStar-SubcommandsAdvanced-PostInitialization",
  );
}
