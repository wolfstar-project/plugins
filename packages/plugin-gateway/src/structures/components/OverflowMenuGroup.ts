import type { APIOverflowMenuGroup } from "discord-api-types/v10";
import { kData, Structure } from "../Structure.js";
import { MenuActionItemComponent } from "./MenuActionItemComponent.js";

/**
 * A group of items of an overflow menu, like discord.js' `OverflowMenuGroup`.
 */
export class OverflowMenuGroup extends Structure<APIOverflowMenuGroup> {
  /**
   * The label of the group, `null` when the group has none.
   */
  public get label(): string | null {
    return this[kData].label ?? null;
  }

  /**
   * The items of the group.
   */
  public get components(): MenuActionItemComponent[] {
    return this[kData].components.map((item) => new MenuActionItemComponent(item));
  }
}
