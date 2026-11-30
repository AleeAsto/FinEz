const icons = {
  home: ["home", 15, 15],
  customers: ["customers", 20, 10],
  sales: ["sales", 15, 16.6667],
  payments: ["payments", 18.3333, 13.3333],
  products: ["products", 16.6667, 16.6667],
  help: ["help", 18, 18],
  settings: ["settings", 16.75, 16.6667],
  logout: ["logout", 15, 15],
  avatar: ["avatar", 12, 12],
  store: ["store", 15.0704, 13.5],
  selector: ["business-selector", 7.5, 14.9167],
  portalBrand: ["portal/badcb", 17.4167, 16.5],
  portalStore: ["portal/2f6e2", 16.5, 14.6667],
  portalCutoff: ["portal/4603b", 19.25, 20.1667],
  portalPayment: ["portal/8d3f3", 18.3333, 19.25],
  portalDebt: ["portal/1364d", 16.6667, 16.6667],
  portalCredit: ["portal/49890", 16.6667, 15],
  portalDue: ["portal/f3154", 12, 13.3333],
  portalCommitment: ["portal/ba409", 22, 16],
  portalCycle: ["portal/2bed2", 12, 13.3333],
  portalArrow: ["portal/45101", 4.93333, 8],
  portalLock: ["portal/20525", 10.6667, 14],
  portalChevron: ["portal/f7636", 8, 4.93333],
  portalHeaderStore: ["portal/50f2f", 15.0704, 13.5],
  portalLogout: ["portal/7adcb", 15, 15],
} as const;

export type FigmaIconName = keyof typeof icons;

export function FigmaIcon({ name, className = "" }: { name: FigmaIconName; className?: string }) {
  const [file, width, height] = icons[name];
  return <img src={`/figma/${file}.svg`} width={width} height={height} style={{ width, height }} alt="" aria-hidden="true" className={`shrink-0 ${className}`} />;
}
