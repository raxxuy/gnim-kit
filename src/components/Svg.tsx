/** @jsxImportSource gnim */

import Gio from "gi://Gio?version=2.0";
import GLib from "gi://GLib?version=2.0";
import Gtk from "gi://Gtk?version=4.0";
import { isEqual } from "es-toolkit";
import { connectSignal, type JSX } from "gnim";
import type { Properties } from "../lib/bind";
import { bindWidget, type ComponentProps } from "../lib/widget";

export namespace Svg {
  export type Source = { markup: string } | { file: string };

  export interface Properties {
    /** `undefined` shows an empty image. */
    source: Source | undefined;
    /** Index of a state defined by the SVG document. */
    state: number;
    /** Overrides the rendering weight. `-1` uses the default. */
    weight: number;
  }

  export type Props = ComponentProps<
    Gtk.Image,
    Properties,
    "paintable" | "file" | "iconName" | "gicon" | "resource"
  > & {
    children?: never;
  };
}

const EMPTY_SVG = `<svg xmlns="http://www.w3.org/2000/svg"/>`;
const encoder = new TextEncoder();

const loadSource = (svg: Gtk.Svg, source: Svg.Source) => {
  try {
    const bytes =
      "markup" in source
        ? GLib.Bytes.new(encoder.encode(source.markup))
        : Gio.File.new_for_path(source.file).load_bytes(null)[0];
    svg.load_from_bytes(bytes);
  } catch (error) {
    logError(error as Error, "Svg: failed to load source");
  }
};

// Applied in this order, so `state` and `weight` act on the loaded document.
const properties: Properties<Svg.Properties, Gtk.Svg> = {
  source: {
    // Gtk.Svg has no way to unload, so an empty document stands in for none.
    apply: (value, svg) => loadSource(svg, value ?? { markup: EMPTY_SVG }),
    equals: isEqual,
  },
  state: { apply: (value, svg) => svg.set_state(value) },
  weight: {
    apply: (value, svg) => {
      svg.weight = value;
    },
  },
};

const createPaintable = (image: Gtk.Image): Gtk.Svg => {
  const paintable = Gtk.Svg.new();
  connectSignal(paintable, "error", (error) => logError(error, "Svg"));
  image.set_from_paintable(paintable);
  return paintable;
};

export const Svg = (props: Svg.Props): JSX.Element => {
  const { ref, rest } = bindWidget(props, {
    properties,
    target: createPaintable,
  });

  return <Gtk.Image {...rest} ref={ref} />;
};
