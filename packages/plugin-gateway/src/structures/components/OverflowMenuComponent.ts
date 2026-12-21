import type { APIOverflowMenuComponent } from "discord-api-types/v10";
import { kData } from "../Structure.js";
import { Component } from "./Component.js";
import { OverflowMenuGroup } from "./OverflowMenuGroup.js";

/**
 * A menu of actions, in an action row or as the accessory of a section, like discord.js' `OverflowMenuComponent`.
 */
export class OverflowMenuComponent extends Component<APIOverflowMenuComponent> {
  /**
   * The groups of items of the menu.
   */
  public get groups(): OverflowMenuGroup[] {
    return this[kData].groups.map((group) => new OverflowMenuGroup(group));
  }
}
