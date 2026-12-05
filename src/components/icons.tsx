import { Home, Search, FileDown, Tv, Heart, Radio, Satellite, Wrench, Server, BookOpen, Stethoscope, Clock, TrendingUp, HardDrive, Cpu } from 'lucide-react';
export const sectionIcon: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number }>> = {
  home: Home, search: Search, devices: Radio, firmware: FileDown, channels: Tv, boot: Cpu, tools: Wrench, satellites: Satellite,
  services: Server, tutorials: BookOpen, troubleshooting: Stethoscope, latest: Clock, popular: TrendingUp, favorites: Heart, files: HardDrive,
};
