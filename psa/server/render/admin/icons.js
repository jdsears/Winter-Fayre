// The few small drawings the admin uses, in lines of the colour of the
// words they stand beside.

import { raw } from '../../html.js'

const icon = (path, cls = 'icon') => raw(`<svg class="${cls}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`)

export const chevron = icon('<path d="M9 5l7 7-7 7"/>', 'icon chevron')
export const arrowUp = icon('<path d="M12 19V5M5 12l7-7 7 7"/>')
export const arrowDown = icon('<path d="M12 5v14M5 12l7 7 7-7"/>')
