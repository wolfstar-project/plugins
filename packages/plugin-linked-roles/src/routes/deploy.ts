import { createHash, timingSafeEqual } from "node:crypto";
import { container } from "@wolfstar/http-framework";
import { Route } from "@wolfstar/plugin-api";
import { respondWithError } from "./errors.js";

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

/**
 * Publishes the metadata fields on a `POST`, for a caller holding the `deploySecret` as a bearer token. It is only
 * registered when a `deploySecret` is set.
 */
export class LinkedRolesDeployRoute extends Route {
  public constructor(context: Route.LoaderContext) {
    super(context, { route: "/linked-roles/deploy", methods: ["POST"], maximumBodyLength: 1024 });
  }

  public async run(request: Route.Request, response: Route.Response): Promise<void> {
    const { linkedRoles } = container;
    const secret = linkedRoles.deploySecret;
    const authorization = request.headers.authorization;

    // Hashing first compares equal lengths whatever the caller sends.
    if (
      !secret ||
      typeof authorization !== "string" ||
      !timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`))
    ) {
      response.unauthorized();
      return;
    }

    try {
      await linkedRoles.deploy();
    } catch (error) {
      respondWithError(response, error);
      return;
    }

    response.noContent();
  }
}
