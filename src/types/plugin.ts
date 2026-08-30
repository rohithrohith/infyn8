import { ReactNode } from 'react';

/**
 * Slot properties for custom button sequences.
 */
export interface SlotProps {
  children?: ReactNode;
}

/**
 * Plugin configuration defining the layout and hooks.
 */
export interface PlayerPlugin {
  name: string;
  setup?: () => void;
}
