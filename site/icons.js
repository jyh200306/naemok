const P = {
  home: '<path d="M4 14 16 4l12 10v13a1 1 0 0 1-1 1h-7v-8h-8v8H5a1 1 0 0 1-1-1z"/>',
  job: '<rect x="4" y="10" width="24" height="17" rx="2.5"/><path d="M11 10V6.5A1.5 1.5 0 0 1 12.500 5h7A1.500 1.500 0 0 1 21 6.500V10M4 17h24"/>',
  career: '<path d="M3 11 16 5l13 6-13 6zM9 14v7c0 2 3 4 7 4s7-2 7-4v-7M29 11v8"/>',
  money: '<rect x="3" y="7" width="26" height="18" rx="3"/><path d="M3 13h26M8 20h6"/>',
  list: '<path d="m5 9 2 2 4-4M5 20l2 2 4-4M16 9h11M16 21h11"/>',
  link: '<path d="M13 19 19 13M14 9l3-3a5.700 5.700 0 0 1 8 8l-3 3M18 23l-3 3a5.700 5.700 0 0 1-8-8l3-3"/>',
  lock: '<rect x="6" y="14" width="20" height="13" rx="2.500"/><path d="M10 14v-4a6 6 0 0 1 12 0v4"/>',
  info: '<circle cx="16" cy="16" r="12"/><path d="M16 15v7M16 10v.5"/>',
  search: '<circle cx="14" cy="14" r="8.500"/><path d="m20.500 20.500 7 7"/>',
  menu: '<path d="M5 9h22M5 16h22M5 23h22"/>',
  close: '<path d="m7 7 18 18M25 7 7 25"/>',
  down: '<path d="m8 12 8 8 8-8"/>',
  compass: '<circle cx="16" cy="16" r="12"/><path d="M20 12l-3 7-7 3 3-7z"/>',
  shield: '<path d="M16 4 26 8v7c0 7-4.500 11-10 13-5.500-2-10-6-10-13V8z"/><path d="m11 16 3 3 7-7"/>',
  play: '<circle cx="16" cy="16" r="12"/><path d="M13 10.500 21 16l-8 5.500z"/>',
};
export const icon = (n, size = 24) => `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
