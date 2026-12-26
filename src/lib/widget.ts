import { omit } from "es-toolkit";
import type { CCProps, JSX } from "gnim";
import { bindProperties, keysOf, type Properties, type Reactive } from "./bind";
import {
  createLifecycle,
  type LifecycleProps,
  lifecycleKeys,
} from "./lifecycle";

export type WidgetProps<W, Omitted extends PropertyKey = never> = Omit<
  Extract<CCProps<W>, { construct?: never }>,
  "construct" | Omitted
> &
  JSX.IntrinsicClassAttributes<W>;

/** Props of a component wrapping widget `W` that binds `P` and consumes `Owned`. */
export type ComponentProps<
  W,
  P,
  Owned extends PropertyKey = never,
> = WidgetProps<W, keyof P | Owned> & LifecycleProps<W> & Reactive<P>;

export type BindWidgetOptions<
  W,
  P,
  Target,
  Owned extends PropertyKey = never,
> = {
  properties: Properties<P, Target>;
  /** Values to bind instead of `props`. */
  values?: Reactive<P>;
  /** Object to bind to. Defaults to the widget; `undefined` skips binding. */
  target?: (widget: W) => Target | undefined;
  /** Extra props not forwarded to the widget. */
  owned?: readonly Owned[];
};

/** Binds `properties` and lifecycle props. Returns the `ref` and `rest` props for the widget. */
export const bindWidget = <
  W,
  P,
  Props extends Reactive<P>,
  Target = W,
  Owned extends keyof Props = never,
>(
  props: Props & LifecycleProps<W>,
  options: BindWidgetOptions<W, P, Target, Owned>,
) => {
  const { properties, values = props, target, owned = [] } = options;
  const attach = bindProperties(values, properties);

  const ref = createLifecycle<W>(props, (widget) => {
    const resolved = target ? target(widget) : (widget as unknown as Target);
    if (resolved !== undefined) attach(resolved);
  });

  // All of these are keys of Props, which TS cannot infer for a generic P.
  const consumed = [
    ...keysOf(properties),
    ...lifecycleKeys,
    ...owned,
  ] as (keyof Props)[];

  type Rest = Omit<Props, keyof P | (typeof lifecycleKeys)[number] | Owned>;
  return { ref, rest: omit(props, consumed) as Rest };
};
