import type { ReactNode } from 'react'

const icons = {
  bolt: <path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z" />,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,
  network: <><path d="M12 5v6m-7 6v-6h14v6m-7-6v6"/><circle cx="12" cy="4" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="19" cy="19" r="2"/></>,
  activity: <path d="M2 12h5l3-7 4 14 3-7h5"/>,
  shield: <><path d="m12 22 1.6-.9c3.4-1.9 6.4-5 6.4-9V5l-8-3-8 3v7.1c0 4 3 7.1 6.4 9L12 22Z"/><path d="m9 12 2 2 4-4"/></>,
  warning: <><path d="M10.3 4.4 2.6 18a1.7 1.7 0 0 0 1.5 2.5h15.8a1.7 1.7 0 0 0 1.5-2.5L13.7 4.4a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/></>,
  reset: <><path d="M3 11a9 9 0 1 1 2.5 7m-2.5-7V5m0 6h6"/></>,
  chevron: <path d="m6 9 6 6 6-6"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  chip: <><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4"/><rect x="10" y="10" width="4" height="4" rx=".5"/></>,
  wave: <><path d="M3 13c3 0 3-5 6-5s3 8 6 8 3-5 6-5"/><path d="M3 4h18v16H3z" opacity=".45"/></>,
  fan: <><circle cx="12" cy="12" r="2"/><path d="M12 10c-4-4 1-8 3-5 1 1 0 4-1 6m0 1c5-2 8 3 4 4-2 1-4-1-5-2m-2 0c-1 6-7 5-7 1 0-2 3-3 6-3"/></>,
  thermometer: <><path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0Z"/><path d="M12 10v8"/></>,
  return: <><path d="M12 2v11M5 13h14m-11 4h8m-6 4h4"/></>,
} satisfies Record<string, ReactNode>

export function Icon({ name, size = 20 }: { name: keyof typeof icons; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    {icons[name]}
  </svg>
}
