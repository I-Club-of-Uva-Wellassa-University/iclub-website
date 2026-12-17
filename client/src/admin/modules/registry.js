/**
 * Central module registry for the iClub admin platform.
 *
 * Adding a new module requires ONLY:
 * 1. Creating a folder under `client/src/admin/modules/<moduleName>/`
 * 2. Adding one object to this array.
 *
 * Both the Sidebar navigation and nested `/admin/*` routes are generated
 * automatically from this list.
 */
export const modules = [
  {
    id: 'registrations',
    label: 'Registrations',
    path: 'registrations',
    group: 'Membership',
    icon: 'Users',
    permission: 'registrations.view',
    component: () => import('./registrations'),
  },
]
