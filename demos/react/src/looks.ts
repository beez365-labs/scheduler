import { useEffect } from 'react';
import mapping from '@beez365/scheduler-core/mappings/mantle.css?url';
import laraDark from '@mantle-ui/react/resources/themes/lara-dark-purple/theme.css?url';
import laraLight from '@mantle-ui/react/resources/themes/lara-light-blue/theme.css?url';
import sagaGreen from '@mantle-ui/react/resources/themes/saga-green/theme.css?url';
import velaOrange from '@mantle-ui/react/resources/themes/vela-orange/theme.css?url';

/** The scheduler on its own, or next to Mantle UI in one of its themes. */
export const LOOKS = [
  { id: 'light', label: 'Light', scheme: 'light' },
  { id: 'dark', label: 'Dark', scheme: 'dark' },
  { id: 'device', label: 'Like my device', scheme: 'light dark' },
  { id: 'lara-light', label: 'Lara Light Blue', scheme: 'light', mantle: laraLight },
  { id: 'lara-dark', label: 'Lara Dark Purple', scheme: 'dark', mantle: laraDark },
  { id: 'saga-green', label: 'Saga Green', scheme: 'light', mantle: sagaGreen },
  { id: 'vela-orange', label: 'Vela Orange (dark)', scheme: 'dark', mantle: velaOrange },
] as const;

export type Look = (typeof LOOKS)[number];

/**
 * Loads the theme of the look. An app with one theme just imports the two files:
 * the theme from Mantle UI, and `@beez365/scheduler-core/mappings/mantle.css`.
 */
export function useLook(look: Look): void {
  const theme = 'mantle' in look ? look.mantle : undefined;
  useEffect(() => {
    document.documentElement.style.colorScheme = look.scheme;
    if (!theme) {
      return;
    }
    const links = [theme, mapping].map(href => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      document.head.append(link);
      return link;
    });
    return () => links.forEach(link => link.remove());
  }, [look, theme]);
}
