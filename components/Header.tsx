import React from 'react';
import { AppView, User } from '../types';
import { ChartPieIcon, UserGroupIcon, DocumentTextIcon, WrenchScrewdriverIcon, Cog6ToothIcon, ArrowLeftOnRectangleIcon, UsersIcon, ReinholdLogo, DocumentDuplicateIcon, ArchiveBoxIcon, BeakerIcon, FactoryIcon, ShapesIcon, ComputerDesktopIcon } from './IconComponents';

interface SidebarProps {
  currentView: AppView;
  setView: (view: AppView) => void;
  currentUser: User;
  onLogout: () => void;
}

const NavItem = ({ icon, label, isActive, onClick }: { icon: React.ReactNode, label: string, isActive: boolean, onClick: () => void }) => (
  <li
    onClick={onClick}
    className={`flex items-center p-3 my-1 rounded-lg cursor-pointer transition-colors ${
      isActive
        ? 'bg-brand-orange text-white'
        : 'text-gray-600 hover:bg-brand-black/80 hover:text-white'
    }`}
  >
    {icon}
    <span className="ml-4 font-medium">{label}</span>
  </li>
);

export const Sidebar: React.FC<SidebarProps> = ({ currentView, setView, currentUser, onLogout }) => {
  const baseNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <ChartPieIcon className="w-6 h-6" /> },
    { id: 'customerDocuments', label: 'Kundenunterlagen', icon: <ArchiveBoxIcon className="w-6 h-6" /> },
    { id: 'deviceInstances', label: 'Prüfung erfassen', icon: <WrenchScrewdriverIcon className="w-6 h-6" /> },
    { id: 'protocols', label: 'Protokolle', icon: <DocumentTextIcon className="w-6 h-6" /> },
  ];

  const masterDataItems = [
     { id: 'manufacturers', label: 'Hersteller', icon: <FactoryIcon className="w-6 h-6" /> },
     { id: 'deviceCategories', label: 'Gerätearten', icon: <ShapesIcon className="w-6 h-6" /> },
     { id: 'deviceTypes', label: 'Gerätetypen', icon: <ComputerDesktopIcon className="w-6 h-6" /> },
     { id: 'managedDevices', label: 'Gerätevorlagen', icon: <DocumentDuplicateIcon className="w-6 h-6" /> },
     { id: 'testEquipment', label: 'Messmittel', icon: <BeakerIcon className="w-6 h-6" /> },
  ]

  const managementItems = [
    { id: 'customers', label: 'Kunden', icon: <UserGroupIcon className="w-6 h-6" /> },
  ];

  const adminNavItem = { id: 'userManagement', label: 'Benutzer', icon: <UsersIcon className="w-6 h-6" /> };
  const settingsNavItem = { id: 'settings', label: 'Einstellungen', icon: <Cog6ToothIcon className="w-6 h-6" /> };

  
  return (
    <aside className="w-72 bg-white text-brand-black flex flex-col shadow-lg border-r border-gray-200">
      <div className="flex items-center justify-center p-6 border-b border-gray-200">
        <ReinholdLogo />
      </div>
      <nav className="flex-1 px-4 py-4 overflow-y-auto">
        <ul>
          {baseNavItems.map(item => (
            <NavItem
              key={item.id}
              label={item.label}
              icon={item.icon}
              isActive={currentView === item.id}
              onClick={() => setView(item.id as AppView)}
            />
          ))}
        </ul>

        <p className="px-3 pt-4 pb-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Verwaltung</p>
         <ul>
          {managementItems.map(item => (
            <NavItem
              key={item.id}
              label={item.label}
              icon={item.icon}
              isActive={currentView === item.id}
              onClick={() => setView(item.id as AppView)}
            />
          ))}
        </ul>

        <p className="px-3 pt-4 pb-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Stammdaten</p>
         <ul>
          {masterDataItems.map(item => (
            <NavItem
              key={item.id}
              label={item.label}
              icon={item.icon}
              isActive={currentView === item.id}
              onClick={() => setView(item.id as AppView)}
            />
          ))}
        </ul>


        <p className="px-3 pt-4 pb-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">System</p>
        <ul>
          {currentUser.name === 'admin' && (
             <NavItem
              key={adminNavItem.id}
              label={adminNavItem.label}
              icon={adminNavItem.icon}
              isActive={currentView === adminNavItem.id}
              onClick={() => setView(adminNavItem.id as AppView)}
            />
          )}
           <NavItem
              key={settingsNavItem.id}
              label={settingsNavItem.label}
              icon={settingsNavItem.icon}
              isActive={currentView === settingsNavItem.id}
              onClick={() => setView(settingsNavItem.id as AppView)}
            />
        </ul>
      </nav>
      <div className="p-4 border-t border-gray-200">
        <p className="text-sm text-center font-medium text-brand-black truncate">Angemeldet als: {currentUser.name}</p>
        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center mt-4 p-2 rounded-md text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <ArrowLeftOnRectangleIcon className="w-5 h-5 mr-2" />
          <span>Abmelden</span>
        </button>
      </div>
    </aside>
  );
};
