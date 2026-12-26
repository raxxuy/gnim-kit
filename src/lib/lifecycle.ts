import { onCleanup, onMount } from "gnim";

export type LifecycleProps<T> = {
  onMount?: (instance: T) => void;
  onCleanup?: (instance: T) => void;
  /** Runs before children and reactive props are applied. */
  ref?: ((instance: T) => void) | Array<(instance: T) => void>;
};

export const lifecycleKeys = [
  "onMount",
  "onCleanup",
  "ref",
] as const satisfies readonly (keyof LifecycleProps<unknown>)[];

/** Creates a widget `ref` that runs each `setup`, then every `props.ref`. */
export const createLifecycle = <T>(
  props: LifecycleProps<T>,
  ...setup: Array<(instance: T) => void>
): ((instance: T) => void) => {
  let instance: T | undefined;

  onMount(() => {
    if (instance !== undefined) props.onMount?.(instance);
  });

  onCleanup(() => {
    if (instance !== undefined) props.onCleanup?.(instance);
  });

  return (value) => {
    instance = value;
    for (const fn of setup) fn(value);
    for (const fn of [props.ref ?? []].flat()) fn(value);
  };
};
