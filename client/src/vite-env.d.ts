/// <reference types="vite/client" />

declare module 'lucide-react' {
  import * as React from 'react';

  export interface LucideProps extends React.SVGProps<SVGSVGElement> {
    size?: number | string;
    color?: string;
    strokeWidth?: number | string;
    absoluteStrokeWidth?: boolean;
    className?: string;
  }

  export type LucideIcon = React.ForwardRefExoticComponent<
    LucideProps & React.RefAttributes<SVGSVGElement>
  >;

  export const Building2: LucideIcon;
  export const Building: LucideIcon;
  export const Compass: LucideIcon;
  export const PlusCircle: LucideIcon;
  export const UserCircle2: LucideIcon;
  export const Github: LucideIcon;
  export const ShieldCheck: LucideIcon;
  export const ShieldAlert: LucideIcon;
  export const CheckCircle2: LucideIcon;
  export const AlertCircle: LucideIcon;
  export const Loader2: LucideIcon;
  export const RefreshCw: LucideIcon;
  export const Server: LucideIcon;
  export const MapPin: LucideIcon;
  export const Search: LucideIcon;
  export const Mail: LucideIcon;
  export const Sparkles: LucideIcon;
  export const ArrowRight: LucideIcon;
  export const ArrowLeft: LucideIcon;
  export const Home: LucideIcon;
  export const Filter: LucideIcon;
  export const Heart: LucideIcon;
  export const Share2: LucideIcon;
  export const Bed: LucideIcon;
  export const Bath: LucideIcon;
  export const Square: LucideIcon;
  export const Eye: LucideIcon;
  export const EyeOff: LucideIcon;
  export const Check: LucideIcon;
  export const X: LucideIcon;
  export const ChevronDown: LucideIcon;
  export const ChevronUp: LucideIcon;
  export const Menu: LucideIcon;
  export const LogOut: LucideIcon;
  export const LayoutDashboard: LucideIcon;
  export const User: LucideIcon;
  export const Users: LucideIcon;
  export const FileText: LucideIcon;
  export const Lock: LucideIcon;
  export const Clock: LucideIcon;
  export const ListOrdered: LucideIcon;
  export const BarChart3: LucideIcon;
  export const Phone: LucideIcon;
  export const LocateFixed: LucideIcon;
  export const Hash: LucideIcon;
  export const SlidersHorizontal: LucideIcon;
  export const List: LucideIcon;
  export const Map: LucideIcon;
  export const Maximize2: LucideIcon;
  export const ChevronLeft: LucideIcon;
  export const ChevronRight: LucideIcon;
  export const ArrowUpDown: LucideIcon;
  export const Layers: LucideIcon;
  export const RotateCcw: LucideIcon;
  export const ImageOff: LucideIcon;
  export const UploadCloud: LucideIcon;
  export const Star: LucideIcon;
  export const Edit2: LucideIcon;
  export const Trash2: LucideIcon;
  export const AlertTriangle: LucideIcon;
  export const ExternalLink: LucideIcon;
  export const Calendar: LucideIcon;
  export const Tag: LucideIcon;
  export const XCircle: LucideIcon;
  export const CheckCircle: LucideIcon;
  export const Waves: LucideIcon;
  export const Dumbbell: LucideIcon;
  export const Shield: LucideIcon;
  export const Zap: LucideIcon;
  export const Car: LucideIcon;
  export const Wifi: LucideIcon;
  export const Video: LucideIcon;
  export const Smile: LucideIcon;
  export const PhoneCall: LucideIcon;
  export const Flame: LucideIcon;
  export const Trees: LucideIcon;
  export const Sun: LucideIcon;
  export const CloudRain: LucideIcon;
  export const BatteryCharging: LucideIcon;
  export const Database: LucideIcon;
  export const Cpu: LucideIcon;
  export const BookmarkCheck: LucideIcon;
  export const Bookmark: LucideIcon;
  export const CreditCard: LucideIcon;
}
