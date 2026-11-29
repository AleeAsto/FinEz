const icons = {
  home: ["home", 15, 15],
  customers: ["customers", 20, 10],
  sales: ["sales", 15, 16.6667],
  payments: ["payments", 18.3333, 13.3333],
  products: ["products", 16.6667, 16.6667],
  settings: ["settings", 16.75, 16.6667],
  logout: ["logout", 15, 15],
  avatar: ["avatar", 12, 12],
  store: ["store", 15.0704, 13.5],
  selector: ["business-selector", 7.5, 14.9167],
} as const;

export type FigmaIconName = keyof typeof icons;

export function FigmaIcon({ name, className = "" }: { name: FigmaIconName; className?: string }) {
  const [file, width, height] = icons[name];
  return <img src={`/figma/${file}.svg`} width={width} height={height} alt="" aria-hidden="true" className={`shrink-0 ${className}`} />;
}
