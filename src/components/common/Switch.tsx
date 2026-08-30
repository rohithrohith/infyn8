import React, { forwardRef } from 'react';

export interface SwitchProps extends Omit<React.ComponentPropsWithoutRef<'button'>, 'children' | 'role'> {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
}

const Switch = forwardRef<HTMLButtonElement, SwitchProps>(
    ({ checked, onCheckedChange, disabled, className = '', ...props }, ref) => {

        const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
            if (disabled) return;
            props.onClick?.(e);
            onCheckedChange(!checked);
        };

        // Styling configurations (adjust these Tailwind utility classes to match your design system)
        const baseSwitchClass = "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
        const bgClass = checked ? "bg-blue-600" : "bg-gray-200";

        const thumbClass = `pointer-events-none block h-5 w-5 rounded-full bg-white shadow-lg ring-0 transition-transform ${ checked ? "translate-x-5" : "translate-x-0.5"
            }`;

        return (
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                disabled={disabled}
                ref={ref}
                onClick={handleClick}
                className={`${ baseSwitchClass } ${ bgClass } ${ className }`}
                {...props} // Captures aria-label, aria-labelledby, id, etc.
            >
                <span className={thumbClass} />
            </button>
        );
    }
);

Switch.displayName = 'Switch';

export default Switch;