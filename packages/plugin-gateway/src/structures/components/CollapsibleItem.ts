import type { APICollapsibleItem } from "discord-api-types/v10";
import { createComponent, type ComponentInCollapsibleItem } from "../../util/components.js";
import { kData, Structure } from "../Structure.js";

/**
 * An item of a collapsible component: a label shown collapsed, and components shown when it expands, like discord.js'
 * `CollapsibleItem`.
 */
export class CollapsibleItem extends Structure<APICollapsibleItem> {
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
   * Whether the item is expanded when the message is first shown, `false` by default.
   */
  public get expanded(): boolean {
    return this[kData].expanded ?? false;
  }

  /**
   * The components shown when the item expands.
   */
  public get components(): ComponentInCollapsibleItem[] {
    return this[kData].components.map((component) =>
      createComponent(component),
    ) as ComponentInCollapsibleItem[];
  }
}
