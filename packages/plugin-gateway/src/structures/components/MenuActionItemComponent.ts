import {
  MenuActionItemStyle,
  type APIMenuActionItemComponent,
  type APIMessageComponentEmoji,
} from "discord-api-types/v10";
import { kData } from "../Structure.js";
import { Component } from "./Component.js";

/**
 * An item of an overflow menu: an action with a custom ID, or a link, like discord.js' `MenuActionItemComponent`.
 */
export class MenuActionItemComponent extends Component<APIMenuActionItemComponent> {
  /**
   * The style of the item, `MenuActionItemStyle.Default` by default.
   */
  public get style(): MenuActionItemStyle {
    return this[kData].style ?? MenuActionItemStyle.Default;
  }

  /**
   * The label of the item.
   */
  public get label(): string {
    return this[kData].label;
  }

  /**
   * The description shown below the label, `null` when the item has none.
   */
  public get description(): string | null {
    return this[kData].description ?? null;
  }

  /**
   * The emoji shown left of the label, `null` when the item has none.
   */
  public get emoji(): APIMessageComponentEmoji | null {
    return this[kData].emoji ?? null;
  }

  /**
   * Whether the item is disabled, `false` by default.
   */
  public get disabled(): boolean {
    return this[kData].disabled ?? false;
  }

  /**
   * The custom ID of the item, `null` for a link item.
   */
  public get customId(): string | null {
    const data = this[kData];
    return "custom_id" in data ? data.custom_id : null;
  }

  /**
   * The URL of the item, `null` for an item with a custom ID.
   */
  public get url(): string | null {
    const data = this[kData];
    return "url" in data ? data.url : null;
  }
}
