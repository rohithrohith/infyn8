import type { SlotProps } from '../types/plugin';

/**
 * Right-side layout slot for projecting custom button sequences.
 */
export function RightGroup({ children }: SlotProps) {
  return <div className="ro-slot-right">{children}</div>;
}
