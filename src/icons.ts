const paths: Record<string, string> = {
  sword: '<path d="m14.5 3.5 6 6-8.8 8.8-3.2.7.7-3.2Z"/><path d="m5 15 4 4M3 21l3-3M14 6l4 4"/>',
  shield: '<path d="M12 3 20 6v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6Z"/><path d="M12 7v9M8.5 10.5h7"/>',
  flame: '<path d="M13 2c1 5-4 5-4 10a5 5 0 0 0 10 0c0-3-2-5-3-7 0 3-2 3-2 5-1-2-1-5-1-8Z"/><path d="M12 22c-3 0-5-2-5-5"/>',
  axe: '<path d="m5 21 9-9M12 4c3-2 7-1 9 1-1 4-4 7-8 7l-3-3Z"/><path d="m4 16 4 4"/>',
  daggers: '<path d="m4 4 7 7-2 2-7-7ZM20 4l-7 7 2 2 7-7Z"/><path d="m7 15-3 5 5-3M17 15l3 5-5-3"/>',
  arrows: '<path d="M4 18 18 4M14 4h4v4M4 12 12 4M8 4h4v4M4 6v4h4"/>',
  tower: '<path d="M5 21V8h14v13M3 8V3h4v3h3V3h4v3h3V3h4v5Z"/><path d="M10 21v-6h4v6"/>',
  chalice: '<path d="M6 3h12l-1 7a5 5 0 0 1-10 0Z"/><path d="M12 15v5M8 21h8M8 6h8"/>',
  banner: '<path d="M5 21V3M5 4h13l-3 4 3 4H5"/><path d="m9 8 2 2 4-4"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7a3 3 0 1 1-3 3"/>',
  drop: '<path d="M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13Z"/><path d="M9 16c0 2 1 3 3 3"/>',
  storm: '<path d="M6 15a4 4 0 0 1 1-8 6 6 0 0 1 11 2 3 3 0 0 1-1 6Z"/><path d="m13 11-3 5h3l-2 5 5-7h-3l2-3Z"/>',
  wall: '<path d="M3 21V5h18v16M3 10h18M3 15h18M8 5v5M16 5v5M6 10v5M13 10v5M18 10v5M9 15v6M16 15v6"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  wound: '<path d="m4 4 16 16M20 4 4 20M8 3l-2 4M16 21l2-4M3 8l4-2M21 16l-4 2"/>',
  fang: '<path d="M5 3c4 3 10 3 14 0-1 8-4 14-7 18-3-4-6-10-7-18Z"/><path d="M9 7c2 1 4 1 6 0"/>',
  hourglass: '<path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>',
  heart: '<path d="M12 21S3 15 3 8a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 7-9 13-9 13Z"/>',
  skull: '<path d="M5 11a7 7 0 1 1 14 0c0 3-2 4-2 6H7c0-2-2-3-2-6Z"/><circle cx="9" cy="11" r="1"/><circle cx="15" cy="11" r="1"/><path d="M9 21v-4M15 21v-4M10 17h4"/>',
  camp: '<path d="m3 20 9-16 9 16ZM12 4v16M7 20l5-8 5 8"/><path d="M4 21h16"/>',
  chest: '<path d="M3 10h18v11H3ZM5 10V7a7 7 0 0 1 14 0v3"/><path d="M10 10h4v5h-4Z"/>',
  boss: '<path d="M4 21V9l4 3 4-8 4 8 4-3v12Z"/><path d="M8 16h8M9 13h.01M15 13h.01"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z"/><path d="M9 3v15M15 6v15"/>',
  deck: '<rect x="7" y="3" width="13" height="17" rx="2"/><path d="M7 7H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2"/>',
  gold: '<circle cx="12" cy="12" r="9"/><path d="M15 8c-1-1-5-1-5 2s5 1 5 4-4 3-5 2M12 5v14"/>',
  volume: '<path d="M4 9v6h4l5 4V5L8 9Z"/><path d="M16 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9Z"/><path d="m17 9 5 6M22 9l-5 6"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  spark: '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/>'
};

export function icon(name: string, className = ''): string {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? paths.spark}</svg>`;
}
