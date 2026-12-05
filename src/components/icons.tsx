import type { ReactNode } from 'react';
// One custom icon set: 24px grid, 1.6 stroke, round caps and joins. `filled` adds a soft tint inside the main shape (active state).
export type IconProps = { size?: number; filled?: boolean; strokeWidth?: number; className?: string };
const mk = (shape: (f: boolean) => ReactNode) =>
  function Icon({ size = 22, filled = false, strokeWidth = 1.6, className }: IconProps) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
        {shape(filled)}
      </svg>
    );
  };
const T = (f: boolean) => (f ? { fill: 'currentColor', fillOpacity: 0.16 } : {});
export const IHome = mk((f) => <><path {...T(f)} d="M4 11.2 12 4l8 7.2V19a1.5 1.5 0 0 1-1.5 1.5h-3.2v-5.1H8.7v5.1H5.5A1.5 1.5 0 0 1 4 19z" /></>);
export const ISearch = mk((f) => <><circle {...T(f)} cx="11" cy="11" r="6.6" /><path d="m16 16 4.4 4.4" /></>);
export const IReceiver = mk((f) => <><rect {...T(f)} x="3" y="8" width="18" height="9" rx="2.8" /><path d="M7 12.5h4" /><circle cx="16.8" cy="12.5" r=".9" fill="currentColor" /><path d="M7 17v2M17 17v2M9 8 7.5 5M15 8l1.5-3" /></>);
export const IFirmware = mk((f) => <><path {...T(f)} d="M6.5 3.5h7L18.5 8.5v11a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 19.5V5A1.5 1.5 0 0 1 6.5 3.5z" /><path d="M13.5 3.5v5h5M12 11v5.2M9.6 14l2.4 2.4 2.4-2.4" /></>);
export const IChannels = mk((f) => <><rect {...T(f)} x="3" y="7" width="18" height="12.5" rx="3" /><path d="m9 3.5 3 3.5 3-3.5M7.5 12.2h5M7.5 15h3.2" /><circle cx="17" cy="13.6" r=".9" fill="currentColor" /></>);
export const IBoot = mk((f) => <><rect {...T(f)} x="6.5" y="6.5" width="11" height="11" rx="2.6" /><rect x="10" y="10" width="4" height="4" rx="1" /><path d="M9.7 3.5v3M14.3 3.5v3M9.7 17.5v3M14.3 17.5v3M3.5 9.7h3M3.5 14.3h3M17.5 9.7h3M17.5 14.3h3" /></>);
export const ITools = mk((f) => <path {...T(f)} d="M15.3 5.2a4.2 4.2 0 0 0-5.3 5.4l-5 5a2 2 0 0 0 2.9 2.9l5-5a4.2 4.2 0 0 0 5.4-5.3l-2.7 2.6-2.4-.6-.7-2.4z" />);
export const ISatellite = mk((f) => <><path {...T(f)} d="M5 8.2 15.8 19A8.6 8.6 0 0 1 5 8.2z" /><path d="m11 13 6-6" /><circle cx="18" cy="6" r="1.3" /><path d="M14.5 3.6a6 6 0 0 1 5.9 5.9" /></>);
export const IServer = mk((f) => <><rect {...T(f)} x="4" y="4.5" width="16" height="6" rx="2" /><rect {...T(f)} x="4" y="13.5" width="16" height="6" rx="2" /><circle cx="7.6" cy="7.5" r=".8" fill="currentColor" /><circle cx="7.6" cy="16.5" r=".8" fill="currentColor" /><path d="M11 7.5h6M11 16.5h6" /></>);
export const IBook = mk((f) => <><path {...T(f)} d="M5.5 5.5A1.5 1.5 0 0 1 7 4h11.5v13.5H7a1.5 1.5 0 0 0-1.5 1.5z" /><path d="M5.5 19A1.5 1.5 0 0 0 7 20.5h11.5v-3M9.5 8h5.5" /></>);
export const IHelp = mk((f) => <><circle {...T(f)} cx="12" cy="12" r="8.2" /><circle cx="12" cy="12" r="3.2" /><path d="m6.3 6.3 3.4 3.4M14.3 14.3l3.4 3.4M17.7 6.3l-3.4 3.4M9.7 14.3l-3.4 3.4" /></>);
export const IClock = mk((f) => <><circle {...T(f)} cx="12" cy="12" r="8.2" /><path d="M12 7.6V12l3 1.8" /></>);
export const ITrend = mk(() => <><path d="m4 16 5-5 3.5 3.5L20 7" /><path d="M15 7h5v5" /></>);
export const IHeart = mk((f) => <path {...T(f)} d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z" />);
export const IFiles = mk((f) => <><path {...T(f)} d="M3.5 7.2A1.7 1.7 0 0 1 5.2 5.5h4.1l2 2.3h7.5a1.7 1.7 0 0 1 1.7 1.7v8.3a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7z" /></>);
export const IBell = mk((f) => <><path {...T(f)} d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" /><path d="M10 20.8a2.2 2.2 0 0 0 4 0" /></>);
export const IMenu = mk(() => <path d="M4.5 7h15M4.5 12h15M4.5 17h9" />);
export const IClose = mk(() => <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />);
export const IDownload = mk(() => <><path d="M12 4v10.2M7.8 10.2 12 14.4l4.2-4.2" /><path d="M5 18.5h14" /></>);
export const sectionIcon: Record<string, (p: IconProps) => ReactNode> = {
  home: IHome, search: ISearch, devices: IReceiver, firmware: IFirmware, channels: IChannels, boot: IBoot, tools: ITools, satellites: ISatellite,
  services: IServer, tutorials: IBook, troubleshooting: IHelp, latest: IClock, popular: ITrend, favorites: IHeart, files: IFiles,
};
