export function hashHue(input: string): number {
  // small, stable hash → hue 0..359
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 360;
}

function hsl(h: number, s: number, l: number) {
  return `hsl(${h}deg ${s}% ${l}%)`;
}

export function tenantAccents(tenantSlug: string) {
  const base = hashHue(tenantSlug);
  // Aurora triad with pleasant contrast in dark UI.
  const a1 = hsl(base, 92, 64);
  const a2 = hsl((base + 135) % 360, 92, 60);
  const a3 = hsl((base + 240) % 360, 92, 62);
  return { accent: a1, accent2: a2, accent3: a3 };
}

export function applyTenantAccents(tenantSlug: string | null) {
  if (typeof document === 'undefined') return;
  if (!tenantSlug) return;
  const { accent, accent2, accent3 } = tenantAccents(tenantSlug);
  const el = document.documentElement;
  el.style.setProperty('--accent', accent);
  el.style.setProperty('--accent-2', accent2);
  el.style.setProperty('--accent-3', accent3);
}

