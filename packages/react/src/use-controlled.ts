import { useState } from 'react';

/**
 * The usual React pair of `value` and `defaultValue`: with a value, the app is in
 * charge and has to pass the new one back; without one, the scheduler keeps it.
 */
export function useControlled<T>(
  value: T | undefined,
  initial: () => T,
  onChange: ((value: T) => void) | undefined
): [T, (value: T) => void] {
  const [own, setOwn] = useState(initial);
  const change = (next: T) => {
    if (value === undefined) {
      setOwn(next);
    }
    onChange?.(next);
  };
  return [value ?? own, change];
}
