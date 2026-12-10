import { NavItem, navItemsFor } from './nav-items';

const ITEMS: NavItem[] = [
  { label: 'Lots', path: '/', roles: ['ATTENDANT', 'MANAGER'] },
  { label: 'Rates', path: '/rates', roles: ['MANAGER'] },
];

describe('navItemsFor', () => {
  it('shows a manager every link', () => {
    expect(navItemsFor('MANAGER', ITEMS).map((item) => item.label)).toEqual(['Lots', 'Rates']);
  });

  it('hides manager links from an attendant', () => {
    expect(navItemsFor('ATTENDANT', ITEMS).map((item) => item.label)).toEqual(['Lots']);
  });

  it('shows no links when nobody is signed in', () => {
    expect(navItemsFor(null, ITEMS)).toEqual([]);
  });
});
