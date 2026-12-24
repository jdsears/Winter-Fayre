// The small drawings the admin uses, in lines of the colour of the words
// they stand beside. Each is beside words that say the same.

import { raw } from '../../html.js'

const icon = (path, { size = 22, cls = 'icon', width = 2 } = {}) => raw(`<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`)

export const chevron = icon('<path d="M9 5l7 7-7 7"/>', { size: 20, cls: 'icon chevron', width: 2.4 })
export const arrowUp = icon('<path d="M12 19V5M5 12l7-7 7 7"/>', { size: 20, width: 2.4 })
export const arrowDown = icon('<path d="M12 5v14M5 12l7 7 7-7"/>', { size: 20, width: 2.4 })
export const plus = icon('<path d="M12 5v14M5 12h14"/>', { size: 20, width: 2.6 })
export const cross = icon('<path d="M6 6l12 12M18 6L6 18"/>', { width: 2.4 })
export const pencil = icon('<path d="M4.5 19.5l1-4.2L15.8 5a2 2 0 0 1 2.9 0l.3.3a2 2 0 0 1 0 2.9L8.7 18.5zM14 6.9l3.1 3.1"/>', { size: 20 })
export const heading = icon('<path d="M6 5v14M18 5v14M6 12h12"/>', { size: 20, width: 2.6 })
export const chain = icon('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', { size: 20, width: 2.2 })
export const lens = icon('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>', { size: 20, width: 2.4 })

// What there is in the menu.
export const home = icon('<path d="M3.5 11.2L12 4l8.5 7.2M5.8 9.6V20h12.4V9.6M10 20v-5.4h4V20"/>')
export const pages = icon('<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 9.4h17M6.6 7.2h.01M9 7.2h.01M7 12.6h5.4M7 15.8h3.2M15.4 12.6h1.8v3.2h-1.8z"/>')
export const news = icon('<path d="M4 5h13v14.5H6.2A2.2 2.2 0 0 1 4 17.3zM17 9.5h3v7.8a2.2 2.2 0 0 1-2.2 2.2M7.4 9h6.2M7.4 12.4h6.2M7.4 15.8h3.8"/>')
export const events = icon('<rect x="4" y="5.5" width="16" height="15" rx="2.5"/><path d="M4 10.5h16M8.2 3.5v4M15.8 3.5v4"/>')
export const photo = icon('<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="8.8" cy="10" r="1.6"/><path d="M4 17.4l5-4.6 3.4 3 3.2-2.8 4.8 4.2"/>')
export const trophy = icon('<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 5.6H4.6c0 2.9 1.4 4.5 3.7 4.8M16 5.6h3.4c0 2.9-1.4 4.5-3.7 4.8M12 14v3.4M8.4 20.2h7.2M10.2 17.4h3.6v2.8h-3.6z"/>')
export const speech = icon('<path d="M4.5 5h15v11.2h-7.9L7.2 20v-3.8H4.5zM8.4 9h7.2M8.4 12.2h4.6"/>')
export const group = icon('<circle cx="9" cy="8.4" r="3.3"/><path d="M3.4 19.6c0-3.3 2.4-5.6 5.6-5.6s5.6 2.3 5.6 5.6M15.4 5.4a3.2 3.2 0 0 1 0 6M17.4 14.4c2 .8 3.2 2.7 3.2 5.2"/>')
export const pound = icon('<circle cx="12" cy="12" r="8.6"/><path d="M14.7 9c-.4-1.1-1.3-1.8-2.4-1.8-1.6 0-2.6 1.1-2.6 2.7v3.9c0 1.1-.4 2-1.2 2.7h6.6M8.5 12.4h4.5"/>')
export const shop = icon('<path d="M4.4 10.4V20h15.2v-9.6M3.4 8.2L5 4h14l1.6 4.2a2.4 2.4 0 0 1-4.3 1.4 2.8 2.8 0 0 1-4.3 0 2.8 2.8 0 0 1-4.3 0 2.4 2.4 0 0 1-4.3-1.4zM10 20v-5h4v5"/>')
export const paving = icon('<path d="M3.5 5.5h17v13h-17zM3.5 12h17M9.2 5.5V12M14.9 5.5V12M12 12v6.5"/>')
export const sliders = icon('<path d="M4 7.2h8.6M17.4 7.2H20M4 16.8h2.6M11.4 16.8H20"/><circle cx="15" cy="7.2" r="2.4"/><circle cx="9" cy="16.8" r="2.4"/>')
export const book = icon('<path d="M12 6.6C10 5.1 7.5 4.6 4 4.8v13c3.5-.2 6 .3 8 1.8 2-1.5 4.5-2 8-1.8v-13c-3.5-.2-6 .3-8 1.8zM12 6.6v13"/>')
export const eye = icon('<path d="M2.8 12S6.2 5.9 12 5.9 21.2 12 21.2 12 17.8 18.1 12 18.1 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.8"/>')
export const lines = icon('<path d="M4 7h16M4 12h16M4 17h16"/>', { width: 2.2 })
export const key = icon('<circle cx="8" cy="12" r="4"/><path d="M12 12h8.4M17 12v3.4M20.4 12v2.6"/>')
