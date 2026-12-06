import type { AriaAttributes } from 'react'

/** How a control is named and described by the row it sits in. */
export type FieldAria = Pick<AriaAttributes, 'aria-label' | 'aria-labelledby' | 'aria-describedby'>
