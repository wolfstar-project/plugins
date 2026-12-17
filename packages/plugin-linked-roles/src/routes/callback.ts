import { container } from "@wolfstar/http-framework";
import { Route } from "@wolfstar/plugin-api";
import { readCookie, STATE_COOKIE, stateCookie } from "./cookie.js";
import { respondWithError } from "./errors.js";

/**
 * The redirect URI of the application: checks the `state`, then links the user.
 */
export class LinkedRolesCallbackRoute extends Route {
  public constructor(context: Route.LoaderContext) {
    super(context, { route: "/linked-roles/callback", methods: ["GET"] });
  }

  public async run(request: Route.Request, response: Route.Response): Promise<void> {
    const { linkedRoles } = container;
    const { code, state } = request.query;

    // The cookie is single use, whatever the outcome.
    response.setHeader("Set-Cookie", stateCookie("", 0, linkedRoles.baseUrl.startsWith("https:")));
    response.setHeader("Cache-Control", "no-store");

    try {
      await linkedRoles.handleCallback({
        code: typeof code === "string" ? code : null,
        state: typeof state === "string" ? state : null,
        cookieState: readCookie(request, STATE_COOKIE),
      });
    } catch (error) {
      respondWithError(response, error);
      return;
    }

    response.html(200, "You are verified. You can go back to Discord.");
  }
}
