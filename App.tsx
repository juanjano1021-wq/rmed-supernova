
import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { AppView, CompanyInfo, Customer, DeviceInfo, ChecklistResult, View, ChecklistStatus, TroubleshootingQuery, ManagedDevice, User, Protocol, ChecklistItemData, DeviceInstance, TestEquipment, ArchivedReport, Manufacturer, DeviceCategory, DeviceType } from './types';
import { Sidebar } from './components/Header';
import { useLocalStorage } from './hooks/useLocalStorage';
import ChecklistView from './components/ChecklistView';
import ReportView from './components/SummaryView';
import TroubleshootingModal from './components/TroubleshootingModal';
import { getTroubleshootingHelp } from './services/geminiService';
import { SparklesIcon, BuildingOfficeIcon, UserGroupIcon, XMarkIcon, DocumentDuplicateIcon, ArchiveBoxIcon, BeakerIcon, FactoryIcon, ShapesIcon, ComputerDesktopIcon, WrenchScrewdriverIcon, TrashIcon } from './components/IconComponents';
import LoginPage from './components/LoginPage';
import ProtocolManagementView from './components/ProtocolManagementView';
import CustomerManagementView from './components/CustomerManagementView';
import DeviceInstanceView from './components/DeviceInstanceView';
import ManagedDeviceView from './components/ManagedDeviceView';
import { TestEquipmentManagementView } from './components/TestEquipmentManagementView';
import CustomerDocumentsView from './components/CustomerDocumentsView';
import ManufacturerManagementView from './components/ManufacturerManagementView';
import DeviceCategoryManagementView from './components/DeviceCategoryManagementView';
import DeviceTypeManagementView from './components/DeviceTypeManagementView';
import { MemoryGame } from './components/MemoryGame';


export const App: React.FC = () => {
  // Authentication State
  const [users, setUsers] = useLocalStorage<User[]>('app_users', []);
  const [currentUser, setCurrentUser] = useLocalStorage<User | null>('current_user', null);

  // States for the main app
  const [view, setView] = useLocalStorage<AppView>('app_view', 'dashboard');
  
  // States for the new management features
  const [companyInfo, setCompanyInfo] = useLocalStorage<CompanyInfo>('company_info', {
    name: 'Reinhold Medizintechnik GmbH', address: 'Möhnestraße 55, 59755 Arnsberg', phone: '', email: 'info@reinhold-medizintechnik.de', fax: ''
  });
  const [customers, setCustomers] = useLocalStorage<Customer[]>('customers', []);
  const [managedDevices, setManagedDevices] = useLocalStorage<ManagedDevice[]>('managed_devices', []);
  const [deviceInstances, setDeviceInstances] = useLocalStorage<DeviceInstance[]>('device_instances', []);
  const [protocols, setProtocols] = useLocalStorage<Protocol[]>('protocols', []);
  const [testEquipment, setTestEquipment] = useLocalStorage<TestEquipment[]>('test_equipment', []);
  const [archivedReports, setArchivedReports] = useLocalStorage<ArchivedReport[]>('archived_reports', []);
  const [manufacturers, setManufacturers] = useLocalStorage<Manufacturer[]>('manufacturers', []);
  const [deviceCategories, setDeviceCategories] = useLocalStorage<DeviceCategory[]>('device_categories', []);
  const [deviceTypes, setDeviceTypes] = useLocalStorage<DeviceType[]>('device_types', []);
  const [newUser, setNewUser] = useState({ name: '', password: '' });
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [isDeleteUsersConfirmOpen, setDeleteUsersConfirmOpen] = useState(false);


  // States for the inspection flow
  const [inspectionView, setInspectionView] = useState<View>(View.CHECKLIST);
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null);
  const [currentChecklistItems, setCurrentChecklistItems] = useState<ChecklistItemData[]>([]);
  const [checklistResults, setChecklistResults] = useState<Record<string, ChecklistResult>>({});
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [troubleshootingQuery, setTroubleshootingQuery] = useState<TroubleshootingQuery | null>(null);
  const [aiHelp, setAiHelp] = useState<string>('');
  const [isLoadingAi, setIsLoadingAi] = useState<boolean>(false);
  const [reportCounter, setReportCounter] = useLocalStorage<number>('report_counter', 0);


  // Seed admin user if none exist
  useEffect(() => {
    if (users.length === 0) {
        setUsers([{ id: crypto.randomUUID(), name: 'admin', password: 'admin' }]);
    }
  }, [users, setUsers]);

  // Auth Handlers
  const handleLogin = async (name: string, pass: string): Promise<boolean> => {
    const user = users.find(u => u.name === name && u.password === pass);
    if (user) {
        setCurrentUser(user);
        return true;
    }
    return false;
  };
  
  const handleLogout = () => {
    setCurrentUser(null);
    setView('dashboard');
  };
  
  // Handlers for Protocol Management
  const handleAddProtocol = (name: string) => {
    const newProtocol: Protocol = { id: crypto.randomUUID(), name, steps: [] };
    setProtocols([...protocols, newProtocol]);
  };

  const handleUpdateProtocol = (updatedProtocol: Protocol) => {
    setProtocols(protocols.map(p => p.id === updatedProtocol.id ? updatedProtocol : p));
  };

  const handleDeleteProtocol = (id: string) => {
    setManagedDevices(prev => prev.map(d => d.protocolId === id ? { ...d, protocolId: undefined } : d));
    setProtocols(protocols.filter(p => p.id !== id));
  };
  
  // Handlers for User Management (Admin only)
  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (newUser.name && newUser.password && !users.find(u => u.name === newUser.name)) {
        setUsers([...users, { ...newUser, id: crypto.randomUUID() }]);
        setNewUser({ name: '', password: '' });
    } else {
        alert("Benutzername existiert bereits oder Felder sind leer.");
    }
  };

  const handleDeleteSelectedUsers = () => {
    if (selectedUserIds.length === 0) return;
    setDeleteUsersConfirmOpen(true);
  };

  const handleConfirmDeleteSelectedUsers = () => {
    setUsers(prev => prev.filter(u => !selectedUserIds.includes(u.id)));
    setSelectedUserIds([]);
    setDeleteUsersConfirmOpen(false);
  };


  // Handlers for inspection flow
  const handleStartInspection = (instance: DeviceInstance) => {
    const managedDevice = managedDevices.find(md => md.id === instance.managedDeviceId);
    const customer = customers.find(c => c.id === instance.customerId);

    if (!managedDevice || !customer) {
      alert("Fehler: Zugehöriger Kunde oder Gerätevorlage nicht gefunden. Prüfung kann nicht gestartet werden.");
      return;
    }
    
    // Resolve IDs to names for the DeviceInfo object
    const manufacturerName = manufacturers.find(m => m.id === managedDevice.manufacturerId)?.name || 'Unbekannt';
    const categoryName = deviceCategories.find(c => c.id === managedDevice.categoryId)?.name || 'Unbekannt';
    const typeName = deviceTypes.find(t => t.id === managedDevice.typeId)?.name || 'Unbekannt';
    const protocol = protocols.find(p => p.id === managedDevice.protocolId);

    const itemsToTest = protocol ? protocol.steps : [];
    
    if (!protocol || itemsToTest.length === 0) {
        alert("Fehler: Für dieses Gerät ist kein Prüfprotokoll mit Prüfschritten hinterlegt.");
        return;
    }

    const testDate = new Date();
    let nextTestDateString = '';

    if (instance.testInterval) {
        const nextDate = new Date(testDate);
        switch (instance.testInterval) {
            case '6 Monate':
                nextDate.setMonth(nextDate.getMonth() + 6);
                break;
            case '1 Jahr':
                nextDate.setFullYear(nextDate.getFullYear() + 1);
                break;
            case '2 Jahre':
                nextDate.setFullYear(nextDate.getFullYear() + 2);
                break;
            case '3 Jahre':
                nextDate.setFullYear(nextDate.getFullYear() + 3);
                break;
        }
        nextTestDateString = nextDate.toISOString().split('T')[0];
    }

    const info: DeviceInfo = {
      category: categoryName,
      manufacturer: manufacturerName,
      model: typeName,
      typeId: managedDevice.typeId,
      protocolId: managedDevice.protocolId,
      protocolName: protocol?.name || 'Allgemeine Prüfung',
      serialNumber: instance.serialNumber,
      inventoryNumber: instance.inventoryNumber,
      customerId: customer.id,
      location: instance.location || '',
      room: instance.room || '',
      inspector: currentUser?.name || '',
      testDate: testDate.toISOString().split('T')[0],
      nextTestDate: nextTestDateString,
      softwareVersion: '',
      remarks: '',
      testEquipment: [],
    };
    setDeviceInfo(info);
    
    setCurrentChecklistItems(itemsToTest);
    
    const latestReport = archivedReports
        .filter(report => report.deviceInfo.serialNumber === instance.serialNumber || (report.deviceInfo.inventoryNumber && report.deviceInfo.inventoryNumber === instance.inventoryNumber))
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0];

    setChecklistResults(
      itemsToTest.reduce((acc, item) => {
        // Find the corresponding item in the previous report by its text content for robustness
        const previousItem = latestReport?.checklistItems.find(ci => ci.text === item.text);
        // If found, get its result using its old ID
        const previousResult = previousItem ? latestReport?.results[previousItem.id] : undefined;
        
        acc[item.id] = { 
          status: ChecklistStatus.PASSED, // Default to PASSED
          notes: '', // Notes are not carried over
          measurement: previousResult?.measurement || '' // Carry over measurement value
        };
        return acc;
      }, {} as Record<string, ChecklistResult>)
    );

    setInspectionView(View.CHECKLIST);
    setView('inspection');
  };

  const handleUpdateResult = (id: string, result: ChecklistResult) => {
    setChecklistResults(prev => ({ ...prev, [id]: result }));
  };

  const handleOpenTroubleshoot = useCallback(async (query: TroubleshootingQuery) => {
    setTroubleshootingQuery(query);
    setIsModalOpen(true);
    setIsLoadingAi(true);
    setAiHelp('');
    try {
      const helpText = await getTroubleshootingHelp(query.device, query.check, query.notes);
      setAiHelp(helpText);
    } catch (error) {
      console.error("Error fetching troubleshooting help:", error);
      setAiHelp("Fehler beim Abrufen der Hilfe. Bitte versuchen Sie es später erneut.");
    } finally {
      setIsLoadingAi(false);
    }
  }, []);

  const handleCompleteInspection = useCallback(() => {
    if (!deviceInfo) return;
    const nextReportNumber = reportCounter + 1;
    setReportCounter(nextReportNumber);
    
    const finalDeviceInfo: DeviceInfo = {
        ...deviceInfo,
        reportNumber: nextReportNumber,
    };

    const newArchivedReport: ArchivedReport = {
        id: crypto.randomUUID(),
        deviceInfo: finalDeviceInfo,
        results: checklistResults,
        checklistItems: currentChecklistItems,
        timestamp: new Date().toISOString(),
    };
    setArchivedReports(prev => [newArchivedReport, ...prev]);
    setDeviceInfo(finalDeviceInfo);
    setInspectionView(View.SUMMARY);
  }, [deviceInfo, checklistResults, currentChecklistItems, setArchivedReports, reportCounter, setReportCounter]);

  const handleStartNew = () => {
    setView('dashboard');
    setDeviceInfo(null);
  };

  const isChecklistComplete = useMemo(() => {
     if (!currentChecklistItems || currentChecklistItems.length === 0) return false;
     return Object.keys(checklistResults).length >= currentChecklistItems.length && Object.values(checklistResults).every((r: ChecklistResult) => r.status !== ChecklistStatus.PENDING);
  }, [checklistResults, currentChecklistItems]);

  if (!currentUser) {
    return <LoginPage onLogin={handleLogin} />;
  }
  
  const renderView = () => {
    switch (view) {
      case 'dashboard':
        return (
          <div>
            <h1 className="text-3xl font-bold text-brand-black">Willkommen, {currentUser.name}!</h1>
            <p className="mt-2 text-lg text-gray-600">Wählen Sie eine Aktion aus der Seitenleiste, um zu beginnen.</p>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                 <div onClick={() => setView('deviceInstances')} className="bg-white p-6 rounded-lg shadow-md hover:shadow-xl hover:bg-brand-orange/10 border-l-4 border-transparent hover:border-brand-orange transition-all cursor-pointer">
                    <WrenchScrewdriverIcon className="w-10 h-10 text-brand-orange mb-3"/>
                    <h2 className="text-xl font-bold text-brand-black">Prüfung erfassen</h2>
                    <p className="text-gray-600 mt-1">Geräte anzeigen und eine neue Prüfung starten.</p>
                </div>
                <div onClick={() => setView('customerDocuments')} className="bg-white p-6 rounded-lg shadow-md hover:shadow-xl hover:bg-brand-orange/10 border-l-4 border-transparent hover:border-brand-orange transition-all cursor-pointer">
                    <ArchiveBoxIcon className="w-10 h-10 text-brand-orange mb-3"/>
                    <h2 className="text-xl font-bold text-brand-black">Kundenunterlagen</h2>
                    <p className="text-gray-600 mt-1">Archivierte Protokolle suchen und anzeigen.</p>
                </div>
                <div onClick={() => setView('protocols')} className="bg-white p-6 rounded-lg shadow-md hover:shadow-xl hover:bg-brand-orange/10 border-l-4 border-transparent hover:border-brand-orange transition-all cursor-pointer">
                    <DocumentDuplicateIcon className="w-10 h-10 text-brand-orange mb-3"/>
                    <h2 className="text-xl font-bold text-brand-black">Protokolle</h2>
                    <p className="text-gray-600 mt-1">Eigene Prüfvorschriften anlegen und bearbeiten.</p>
                </div>
                 <div onClick={() => setView('testEquipment')} className="bg-white p-6 rounded-lg shadow-md hover:shadow-xl hover:bg-brand-orange/10 border-l-4 border-transparent hover:border-brand-orange transition-all cursor-pointer">
                    <BeakerIcon className="w-10 h-10 text-brand-orange mb-3"/>
                    <h2 className="text-xl font-bold text-brand-black">Messmittel</h2>
                    <p className="text-gray-600 mt-1">Eigene Mess- und Prüfmittel verwalten.</p>
                </div>
                <div onClick={() => setView('customers')} className="bg-white p-6 rounded-lg shadow-md hover:shadow-xl hover:bg-brand-orange/10 border-l-4 border-transparent hover:border-brand-orange transition-all cursor-pointer">
                    <UserGroupIcon className="w-10 h-10 text-brand-orange mb-3"/>
                    <h2 className="text-xl font-bold text-brand-black">Kunden</h2>
                    <p className="text-gray-600 mt-1">Kunden anlegen, bearbeiten oder anzeigen.</p>
                </div>
                 <div className="bg-white p-6 rounded-lg shadow-md col-span-1 md:col-span-2 lg:grid-cols-3 xl:col-span-4">
                    <h3 className="text-lg font-bold text-brand-black mb-3">Stammdaten</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div onClick={() => setView('manufacturers')} className="bg-gray-50 p-4 rounded-lg hover:shadow-lg hover:bg-brand-orange/10 border-l-4 border-transparent hover:border-brand-orange transition-all cursor-pointer">
                            <FactoryIcon className="w-8 h-8 text-brand-orange mb-2"/>
                            <h2 className="text-lg font-bold text-brand-black">Hersteller</h2>
                        </div>
                         <div onClick={() => setView('deviceCategories')} className="bg-gray-50 p-4 rounded-lg hover:shadow-lg hover:bg-brand-orange/10 border-l-4 border-transparent hover:border-brand-orange transition-all cursor-pointer">
                            <ShapesIcon className="w-8 h-8 text-brand-orange mb-2"/>
                            <h2 className="text-lg font-bold text-brand-black">Gerätearten</h2>
                        </div>
                         <div onClick={() => setView('deviceTypes')} className="bg-gray-50 p-4 rounded-lg hover:shadow-lg hover:bg-brand-orange/10 border-l-4 border-transparent hover:border-brand-orange transition-all cursor-pointer">
                            <ComputerDesktopIcon className="w-8 h-8 text-brand-orange mb-2"/>
                            <h2 className="text-lg font-bold text-brand-black">Gerätetypen</h2>
                        </div>
                        <div onClick={() => setView('managedDevices')} className="bg-gray-50 p-4 rounded-lg hover:shadow-lg hover:bg-brand-orange/10 border-l-4 border-transparent hover:border-brand-orange transition-all cursor-pointer">
                            <DocumentDuplicateIcon className="w-8 h-8 text-brand-orange mb-2"/>
                            <h2 className="text-lg font-bold text-brand-black">Gerätevorlagen</h2>
                        </div>
                    </div>
                </div>
            </div>
             <div className="mt-8 bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-2xl font-bold text-brand-black mb-4">Kurze Pause gefällig?</h2>
                <MemoryGame />
            </div>
          </div>
        );
      case 'userManagement':
        if (currentUser.name !== 'admin') return <p>Zugriff verweigert.</p>;
        return (
             <div>
                <h1 className="text-3xl font-bold text-brand-black mb-6">Benutzerverwaltung</h1>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-1">
                        <form onSubmit={handleAddUser} className="bg-white p-6 rounded-lg shadow-md">
                            <h2 className="text-xl font-semibold mb-4 text-brand-black">Neuen Benutzer anlegen</h2>
                            <div className="space-y-4">
                                <input value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} placeholder="Benutzername" className="w-full px-3 py-2 border border-transparent rounded-md bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange" required />
                                <input value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} placeholder="Passwort" type="password" className="w-full px-3 py-2 border border-transparent rounded-md bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange" required />
                                <button type="submit" className="w-full bg-brand-black text-white py-2 rounded-md hover:bg-brand-black/80 transition-colors">Benutzer speichern</button>
                            </div>
                        </form>
                    </div>
                    <div className="lg:col-span-2">
                        <div className="bg-white p-6 rounded-lg shadow-md">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-semibold text-brand-black">Bestehende Benutzer</h2>
                                {selectedUserIds.length > 0 && (
                                    <button
                                        onClick={handleDeleteSelectedUsers}
                                        className="flex items-center gap-2 bg-red-600 text-white font-bold py-2 px-4 rounded-md hover:bg-red-700 transition-colors"
                                    >
                                        <TrashIcon className="w-5 h-5" />
                                        <span>Auswahl löschen ({selectedUserIds.length})</span>
                                    </button>
                                )}
                            </div>
                             <div className="space-y-3 max-h-96 overflow-y-auto">
                                {users.filter(u => u.name !== 'admin').length > 0 ? (
                                <>
                                    <div className="border-b pb-2 mb-2 flex items-center gap-4 px-4">
                                        <input
                                            type="checkbox"
                                            id="select-all-users"
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setSelectedUserIds(users.filter(u => u.name !== 'admin').map(u => u.id));
                                                } else {
                                                    setSelectedUserIds([]);
                                                }
                                            }}
                                            checked={users.filter(u => u.name !== 'admin').length > 0 && selectedUserIds.length === users.filter(u => u.name !== 'admin').length}
                                            className="h-5 w-5 rounded border-gray-300 text-brand-orange focus:ring-brand-orange"
                                        />
                                        <label htmlFor="select-all-users" className="font-semibold text-gray-600 cursor-pointer">Alle auswählen</label>
                                    </div>
                                    {users.filter(u => u.name !== 'admin').map(u => (
                                        <div key={u.id} className={`border rounded-md p-4 flex justify-between items-center transition-colors ${selectedUserIds.includes(u.id) ? 'bg-orange-100 border-brand-orange' : 'bg-gray-50'}`}>
                                           <div className="flex items-center gap-4 flex-grow">
                                             <input
                                                type="checkbox"
                                                id={`user-${u.id}`}
                                                checked={selectedUserIds.includes(u.id)}
                                                onChange={() => {
                                                    setSelectedUserIds(prev =>
                                                        prev.includes(u.id) ? prev.filter(i => i !== u.id) : [...prev, u.id]
                                                    );
                                                }}
                                                className="h-5 w-5 rounded border-gray-300 text-brand-orange focus:ring-brand-orange"
                                             />
                                             <label htmlFor={`user-${u.id}`} className="font-bold text-gray-800 cursor-pointer flex-grow">
                                                {u.name}
                                             </label>
                                           </div>
                                        </div>
                                    ))}
                                </>
                                ) : (
                                    <p className="text-gray-500 text-center py-8">Noch keine Benutzer angelegt.</p>
                                )}
                             </div>
                        </div>
                    </div>
                </div>
                 {isDeleteUsersConfirmOpen && (
                    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50">
                      <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-xl font-bold text-brand-black mb-4">Löschung bestätigen</h3>
                        <p className="text-gray-600 mb-6">
                            Möchten Sie die {selectedUserIds.length} ausgewählte(n) Benutzer wirklich endgültig löschen?
                        </p>
                        <div className="flex justify-end gap-4">
                          <button
                            type="button"
                            onClick={() => setDeleteUsersConfirmOpen(false)}
                            className="bg-gray-200 text-gray-800 font-bold py-2 px-4 rounded-md hover:bg-gray-300"
                          >
                            Abbrechen
                          </button>
                          <button
                            type="button"
                            onClick={handleConfirmDeleteSelectedUsers}
                            className="bg-red-600 text-white font-bold py-2 px-4 rounded-md hover:bg-red-700"
                          >
                            Endgültig löschen
                          </button>
                        </div>
                      </div>
                    </div>
                )}
            </div>
        );
      case 'customers':
        return (
            <CustomerManagementView 
                customers={customers}
                setCustomers={setCustomers}
                deviceInstances={deviceInstances}
                setDeviceInstances={setDeviceInstances}
                currentUser={currentUser}
            />
        );
       case 'deviceInstances':
        return (
            <DeviceInstanceView
                customers={customers}
                managedDevices={managedDevices}
                setManagedDevices={setManagedDevices}
                protocols={protocols}
                deviceInstances={deviceInstances}
                setDeviceInstances={setDeviceInstances}
                onStartInspection={handleStartInspection}
                manufacturers={manufacturers}
                deviceCategories={deviceCategories}
                deviceTypes={deviceTypes}
                archivedReports={archivedReports}
            />
        );
       case 'protocols':
        return (
            <ProtocolManagementView 
                protocols={protocols}
                onAddProtocol={handleAddProtocol}
                onUpdateProtocol={handleUpdateProtocol}
                onDeleteProtocol={handleDeleteProtocol}
            />
        );
        case 'testEquipment':
            return (
                <TestEquipmentManagementView
                    equipment={testEquipment}
                    setEquipment={setTestEquipment}
                    archivedReports={archivedReports}
                    deviceTypes={deviceTypes}
                />
            );
        case 'customerDocuments':
            return (
                <CustomerDocumentsView 
                    archivedReports={archivedReports}
                    companyInfo={companyInfo}
                    customers={customers}
                />
            );
         case 'manufacturers':
            return <ManufacturerManagementView 
                        manufacturers={manufacturers} 
                        setManufacturers={setManufacturers} 
                        managedDevices={managedDevices} 
                        setManagedDevices={setManagedDevices}
                        currentUser={currentUser}
                    />;
        case 'deviceCategories':
            return <DeviceCategoryManagementView 
                        deviceCategories={deviceCategories} 
                        setDeviceCategories={setDeviceCategories} 
                        managedDevices={managedDevices} 
                        setManagedDevices={setManagedDevices}
                        currentUser={currentUser}
                    />;
        case 'deviceTypes':
            return <DeviceTypeManagementView 
                        deviceTypes={deviceTypes} 
                        setDeviceTypes={setDeviceTypes} 
                        managedDevices={managedDevices} 
                        setManagedDevices={setManagedDevices}
                        currentUser={currentUser}
                    />;
        case 'managedDevices':
            return <ManagedDeviceView
                        managedDevices={managedDevices}
                        setManagedDevices={setManagedDevices}
                        protocols={protocols}
                        manufacturers={manufacturers}
                        deviceCategories={deviceCategories}
                        deviceTypes={deviceTypes}
                   />;
      case 'settings':
        return (
            <div>
                <h1 className="text-3xl font-bold text-brand-black mb-6">Einstellungen</h1>
                <div className="bg-white p-8 rounded-lg shadow-md max-w-2xl mx-auto">
                    <h2 className="text-xl font-semibold mb-4 text-brand-black">Eigene Firmendaten</h2>
                     <div className="space-y-4">
                        <input value={companyInfo.name} onChange={e => setCompanyInfo({...companyInfo, name: e.target.value})} placeholder="Firmenname" className="w-full px-3 py-2 border-transparent rounded-md bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange" />
                        <input value={companyInfo.address} onChange={e => setCompanyInfo({...companyInfo, address: e.target.value})} placeholder="Adresse (Straße, PLZ Ort)" className="w-full px-3 py-2 border-transparent rounded-md bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange" />
                        <input value={companyInfo.phone} onChange={e => setCompanyInfo({...companyInfo, phone: e.target.value})} placeholder="Telefon" className="w-full px-3 py-2 border-transparent rounded-md bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange" />
                        <input value={companyInfo.email} onChange={e => setCompanyInfo({...companyInfo, email: e.target.value})} placeholder="E-Mail" className="w-full px-3 py-2 border-transparent rounded-md bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange" />
                        <input value={companyInfo.fax} onChange={e => setCompanyInfo({...companyInfo, fax: e.target.value})} placeholder="Fax" className="w-full px-3 py-2 border-transparent rounded-md bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange" />
                        <p className="text-sm text-gray-500 pt-2">Die Daten werden automatisch gespeichert.</p>
                    </div>
                </div>
            </div>
        );
      case 'inspection':
        if (!deviceInfo) {
             return <div className="text-center p-8">
                <h2 className="text-2xl font-semibold text-red-600">Fehler</h2>
                <p className="mt-2">Keine Prüfungsdaten gefunden. Bitte starten Sie eine neue Prüfung über den Gerätepark.</p>
            </div>
        }
        return (
           <>
            {inspectionView === View.CHECKLIST && (
              <ChecklistView 
                checklistItems={currentChecklistItems} 
                results={checklistResults} 
                onUpdateResult={handleUpdateResult} 
                onOpenTroubleshoot={(check, notes) => handleOpenTroubleshoot({device: `${deviceInfo.manufacturer} ${deviceInfo.model} (SN: ${deviceInfo.serialNumber})`, check, notes})}
                onComplete={handleCompleteInspection}
                isComplete={isChecklistComplete}
                deviceInfo={deviceInfo}
                setDeviceInfo={setDeviceInfo}
                allTestEquipment={testEquipment}
              />
            )}
            {inspectionView === View.SUMMARY && (
              <ReportView 
                companyInfo={companyInfo}
                customers={customers}
                deviceInfo={deviceInfo} 
                results={checklistResults} 
                checklistItems={currentChecklistItems}
                onStartNew={handleStartNew}
              />
            )}
           </>
        );
      default:
        return <h1>Ansicht nicht gefunden</h1>;
    }
  };

  return (
    <div className="flex min-h-screen bg-brand-gray-light font-sans">
      <Sidebar 
        currentView={view} 
        setView={setView} 
        currentUser={currentUser}
        onLogout={handleLogout}
      />
      <main className="flex-1 p-8 overflow-auto">
        {renderView()}
      </main>
      
      {isModalOpen && troubleshootingQuery && (
        <TroubleshootingModal
          query={troubleshootingQuery}
          aiHelp={aiHelp}
          isLoading={isLoadingAi}
          onClose={() => setIsModalOpen(false)}
        />
      )}
    </div>
  );
};
