import type { SlotProps } from '../types/plugin';

/**
 * Left-side layout slot for projecting custom button sequences.
 */
export function LeftGroup({ children }: SlotProps) {
  return <div className="ro-slot-left">{children}</div>;
}
