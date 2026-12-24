import { UserRole } from './auth/auth.models';

export interface NavItem {
  label: string;
  path: string;
  /** Roles that see this link. Keep in line with the route's guard. */
  roles: UserRole[];
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Lots', path: '/', roles: ['ATTENDANT', 'MANAGER'] },
  { label: 'Sessions', path: '/sessions', roles: ['ATTENDANT', 'MANAGER'] },
  { label: 'Analytics', path: '/analytics', roles: ['ATTENDANT', 'MANAGER'] },
  { label: 'Rates', path: '/rates', roles: ['MANAGER'] },
  { label: 'Revenue', path: '/reports', roles: ['MANAGER'] },
];

export function navItemsFor(role: UserRole | null, items: NavItem[] = NAV_ITEMS): NavItem[] {
  return role ? items.filter((item) => item.roles.includes(role)) : [];
}
