import {
  computed,
  isAccessor,
  type MaybeAccessor,
  renderEffect,
  untrack,
} from "gnim";

/** Reads a static value or an accessor. Accessor reads are tracked. */
export const read = <T>(value: MaybeAccessor<T>): T =>
  isAccessor(value) ? value() : value;

export type Equals<T> = (a: T, b: T) => boolean;

export type Reactive<T> = { [K in keyof T]?: MaybeAccessor<T[K]> };

export type Property<T, Target> = {
  apply: (value: T, target: Target) => void;
  /** Equal values are not re-applied. Defaults to `Object.is`. */
  equals?: Equals<T>;
};

/** Applied in declaration order. */
export type Properties<T, Target> = {
  [K in keyof T]-?: Property<T[K], Target>;
};

export const keysOf = <T extends object>(object: T) =>
  Object.keys(object) as (keyof T)[];

/**
 * Keeps imperative setters in sync with props that may be static or reactive.
 * Returns an `attach(target)` function, typically called from a widget `ref`.
 */
export const bindProperties =
  <T, Target>(props: Reactive<T>, properties: Properties<T, Target>) =>
  (target: Target): void => {
    const bind = <K extends keyof T>(key: K) => {
      const source: MaybeAccessor<T[K]> | undefined = props[key];
      if (source === undefined) return;

      const { apply, equals } = properties[key];
      const value = computed(() => read(source), { equals });
      renderEffect(() => {
        const next = value();
        untrack(() => apply(next, target));
      });
    };

    for (const key of keysOf(properties)) bind(key);
  };
