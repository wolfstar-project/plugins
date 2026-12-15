import { container } from "@wolfstar/http-framework";
import { Route } from "@wolfstar/plugin-api";
import { stateCookie } from "./cookie.js";

/**
 * The Linked Roles Verification URL of the application: sends the user to Discord's consent screen.
 */
export class LinkedRolesVerifyRoute extends Route {
  public constructor(context: Route.LoaderContext) {
    super(context, { route: "/linked-roles/verify-user", methods: ["GET"] });
  }

  public run(_request: Route.Request, response: Route.Response): void {
    const { linkedRoles } = container;
    const { url, state } = linkedRoles.createAuthorizeUrl();

    response.setHeader(
      "Set-Cookie",
      stateCookie(
        state,
        Math.ceil(linkedRoles.stateTtl / 1000),
        linkedRoles.baseUrl.startsWith("https:"),
      ),
    );
    response.setHeader("Cache-Control", "no-store");
    response.status(302).setHeader("Location", url);
    response.end();
  }
}
