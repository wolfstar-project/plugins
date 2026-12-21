import type { APICollapsibleComponent } from "discord-api-types/v10";
import { kData } from "../Structure.js";
import { CollapsibleItem } from "./CollapsibleItem.js";
import { Component } from "./Component.js";

/**
 * A top-level message component grouping components into items that expand, like discord.js'
 * `CollapsibleComponent`.
 */
export class CollapsibleComponent extends Component<APICollapsibleComponent> {
  /**
   * The items of the collapsible.
   */
  public get items(): CollapsibleItem[] {
    return this[kData].items.map((item) => new CollapsibleItem(item));
  }
}
