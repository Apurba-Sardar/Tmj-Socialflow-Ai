import {
  Calendar,
  Globe,
  Image,
  LayoutDashboard,
  Megaphone,
  Radio,
  Repeat,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

import type { Route } from 'next';

export type NavGroup = 'Publish' | 'Content' | 'Setup';

export interface NavItem {
  href: Route;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  group: NavGroup;
  primary: boolean;
}

export const NAV_GROUPS: NavGroup[] = ['Publish', 'Content', 'Setup'];

export const NAV_ITEMS: NavItem[] = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    shortLabel: 'Home',
    icon: LayoutDashboard,
    group: 'Publish',
    primary: true,
  },
  {
    href: '/scheduler',
    label: 'Scheduler',
    shortLabel: 'Schedule',
    icon: Calendar,
    group: 'Publish',
    primary: true,
  },
  {
    href: '/ai-pipeline',
    label: 'AI pipeline',
    shortLabel: 'Pipeline',
    icon: Sparkles,
    group: 'Publish',
    primary: true,
  },
  {
    href: '/campaigns',
    label: 'Campaigns',
    shortLabel: 'Campaigns',
    icon: Megaphone,
    group: 'Publish',
    primary: false,
  },
  {
    href: '/automation',
    label: 'Automation',
    shortLabel: 'Automation',
    icon: Repeat,
    group: 'Publish',
    primary: false,
  },
  {
    href: '/wordpress-hub',
    label: 'WordPress hub',
    shortLabel: 'WordPress',
    icon: Globe,
    group: 'Content',
    primary: false,
  },
  {
    href: '/media-library',
    label: 'Media',
    shortLabel: 'Media',
    icon: Image,
    group: 'Content',
    primary: false,
  },
  {
    href: '/admin/channels',
    label: 'Channels',
    shortLabel: 'Channels',
    icon: Radio,
    group: 'Setup',
    primary: false,
  },
];

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
