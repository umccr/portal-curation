import { useLocation } from 'react-router';
import {
  ClipboardCheck,
  House,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Table2,
  type LucideIcon,
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/Tooltip';
import { cn } from '@/utils/cn';
import { SidebarNavLink } from './SidebarNavLink';
import { useAppShell } from '../../context/app-shell-context';

interface PrimaryNavItem {
  path: string;
  label: string;
  icon: LucideIcon;
  sublabel?: string;
  /** Path prefix that marks the item active; defaults to `path`. */
  activePrefix?: string;
}

const navItems: PrimaryNavItem[] = [
  { path: '/', label: 'Overview', icon: LayoutDashboard },
  { path: '/curation-lims', label: 'Curation LIMS', icon: ClipboardCheck },
  { path: '/lims/lims', label: 'LIMS tables', icon: Table2, activePrefix: '/lims' },
];

/**
 * The hub, at the portal root. A plain anchor on purpose: `/` is outside this app's router basename
 * (`/curation/`), so it must be a full page load into the hub app, not a client-side navigation.
 */
const PORTAL_HOME_URL = '/';

function isNavItemActive(pathname: string, item: PrimaryNavItem) {
  if (item.path === '/') return pathname === '/';
  return pathname.startsWith(item.activePrefix ?? item.path);
}

function PortalHomeLink({ collapsed }: { collapsed: boolean }) {
  const link = (
    <a
      href={PORTAL_HOME_URL}
      aria-label={collapsed ? 'Portal home' : undefined}
      className={cn(
        'group flex items-center rounded-md px-3 py-2 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:outline-none dark:text-[#9dabb9] dark:hover:bg-[#1e252e] dark:hover:text-white dark:focus-visible:ring-offset-[#111418]',
        collapsed ? 'justify-center' : 'gap-3'
      )}
    >
      <House className='h-4 w-4 shrink-0 dark:group-hover:text-[#137fec]' />
      {!collapsed && <span className='whitespace-nowrap'>Portal home</span>}
    </a>
  );

  if (!collapsed) return link;

  return (
    <Tooltip delayDuration={100}>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side='right' variant='light' size='sm' showArrow={false}>
        Portal home
      </TooltipContent>
    </Tooltip>
  );
}

export function Sidebar() {
  const location = useLocation();
  const { isSidebarCollapsed: isCollapsed, toggleSidebar } = useAppShell();

  return (
    <aside
      className={`${isCollapsed ? 'w-16' : 'w-48'} flex shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-300 dark:border-[#2d3540] dark:bg-[#111418]`}
    >
      <div className={`flex items-center p-4 ${isCollapsed ? 'justify-center' : 'gap-3'}`}>
        <div className='bg-primary dark:shadow-primary/20 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg shadow-lg'>
          <ClipboardCheck className='text-primary-foreground h-5 w-5' />
        </div>
        {!isCollapsed && (
          <div>
            <div className='text-sm leading-tight font-bold text-slate-900 dark:text-white'>
              CCGCM
            </div>
            <div className='text-caption mt-0.5 leading-tight font-semibold tracking-wider text-slate-400 uppercase dark:text-[#9dabb9]/60'>
              Curation
            </div>
          </div>
        )}
      </div>

      <nav className='flex-1 space-y-0.5 p-3'>
        {navItems.map((item) => (
          <SidebarNavLink
            key={item.path}
            to={item.path}
            label={item.label}
            sublabel={item.sublabel}
            icon={item.icon}
            active={isNavItemActive(location.pathname, item)}
            collapsed={isCollapsed}
          />
        ))}
      </nav>

      <div className='border-t border-slate-200 p-3 dark:border-[#2d3540]'>
        <PortalHomeLink collapsed={isCollapsed} />
      </div>

      <div
        className={`border-t border-slate-200 p-3 dark:border-[#2d3540] ${isCollapsed ? 'text-center' : ''}`}
      >
        <button
          type='button'
          onClick={toggleSidebar}
          className='flex w-full items-center justify-center gap-2 rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 dark:text-[#9dabb9] dark:hover:bg-[#1e252e]'
          title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <PanelLeftOpen className='h-4 w-4' />
          ) : (
            <>
              <PanelLeftClose className='h-4 w-4' />
              <span className='text-xs'>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
