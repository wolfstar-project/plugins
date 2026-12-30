import type { APIColorPickerComponent } from "discord-api-types/v10";
import { kData } from "../Structure.js";
import { Component } from "./Component.js";

/**
 * A modal component to pick a color.
 */
export class ColorPickerComponent extends Component<APIColorPickerComponent> {
  /**
   * The custom ID of the color picker.
   */
  public get customId(): string {
    return this[kData].custom_id;
  }

  /**
   * Whether picking a color is required to submit the modal, `true` by default.
   */
  public get required(): boolean {
    return this[kData].required ?? true;
  }

  /**
   * The color picked by default, as a 24-bit RGB integer, `null` when the picker has none.
   */
  public get default(): number | null {
    return this[kData].default ?? null;
  }
}
