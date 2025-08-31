import React, { useState, useMemo, useRef } from 'react';
import { Customer, ManagedDevice, DeviceInstance, Manufacturer, DeviceCategory, DeviceType, Protocol, DeviceInstanceStatus, NotTestableReason, ArchivedReport } from '../types';
import { PlusIcon, TrashIcon, WrenchScrewdriverIcon, ChevronDownIcon, UserGroupIcon, ArrowUpTrayIcon, ArrowDownTrayIcon, ClipboardDocumentListIcon, ExclamationTriangleIcon, ArrowPathIcon } from './IconComponents';
import { downloadCSV, handleFileUpload } from '../services/csvUtils';

interface DeviceInstanceViewProps {
    customers: Customer[];
    managedDevices: ManagedDevice[];
    setManagedDevices: React.Dispatch<React.SetStateAction<ManagedDevice[]>>;
    protocols: Protocol[];
    deviceInstances: DeviceInstance[];
    setDeviceInstances: React.Dispatch<React.SetStateAction<DeviceInstance[]>>;
    onStartInspection: (instance: DeviceInstance) => void;
    manufacturers: Manufacturer[];
    deviceCategories: DeviceCategory[];
    deviceTypes: DeviceType[];
    archivedReports: ArchivedReport[];
}

const DeviceInstanceView: React.FC<DeviceInstanceViewProps> = ({ 
    customers, 
    managedDevices, 
    setManagedDevices,
    protocols,
    deviceInstances, 
    setDeviceInstances, 
    onStartInspection, 
    manufacturers,
    deviceCategories,
    deviceTypes,
    archivedReports
}) => {
    
    const initialFormState = { 
        customerId: '', 
        manufacturerId: '', 
        categoryId: '', 
        typeId: '', 
        protocolId: '', 
        serialNumber: '', 
        inventoryNumber: '', 
        location: '', 
        room: '',
        testType: '',
        testInterval: '',
        orderNumber: ''
    };
    const [newInstance, setNewInstance] = useState(initialFormState);
    const [showForm, setShowForm] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
    const [selectedInstanceForStatus, setSelectedInstanceForStatus] = useState<DeviceInstance | null>(null);
    const [statusModalReason, setStatusModalReason] = useState<NotTestableReason>('NOT_FOUND');
    const [statusModalNotes, setStatusModalNotes] = useState('');

    const toggleExpand = (id: string) => {
        setExpandedItems(prev => ({ ...prev, [id]: !prev[id] }));
    };
    
    const inputStyle = "w-full px-3 py-2 border-transparent rounded-md bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange";

    const handleAddInstance = (e: React.FormEvent) => {
        e.preventDefault();
        if(newInstance.customerId && newInstance.manufacturerId && newInstance.categoryId && newInstance.typeId && newInstance.serialNumber) {
            
            let managedDevice = managedDevices.find(d =>
                d.manufacturerId === newInstance.manufacturerId &&
                d.categoryId === newInstance.categoryId &&
                d.typeId === newInstance.typeId
            );

            if (!managedDevice) {
                const newManagedDevice: ManagedDevice = {
                    id: crypto.randomUUID(),
                    manufacturerId: newInstance.manufacturerId,
                    categoryId: newInstance.categoryId,
                    typeId: newInstance.typeId,
                    protocolId: newInstance.protocolId || undefined,
                };
                setManagedDevices(prev => [...prev, newManagedDevice]);
                managedDevice = newManagedDevice;
            }

            const instanceToAdd: DeviceInstance = {
                id: crypto.randomUUID(),
                customerId: newInstance.customerId,
                managedDeviceId: managedDevice.id,
                serialNumber: newInstance.serialNumber,
                inventoryNumber: newInstance.inventoryNumber,
                location: newInstance.location,
                room: newInstance.room,
                testType: newInstance.testType ? newInstance.testType as 'STK' | 'MTK' | 'DGUV V3' | 'Inspektion' : undefined,
                testInterval: newInstance.testInterval ? newInstance.testInterval as '6 Monate' | '1 Jahr' | '2 Jahre' | '3 Jahre' : undefined,
                orderNumber: newInstance.orderNumber || undefined,
                status: 'READY_FOR_TEST',
            };

            setDeviceInstances(prev => [...prev, instanceToAdd]);
            setNewInstance(initialFormState);
            setShowForm(false);
        } else {
            alert('Bitte Kunde, Hersteller, Geräteart, Gerätetyp und Seriennummer auswählen/eingeben.');
        }
    }

    const handleDeleteInstance = (id: string) => {
        if(window.confirm("Möchten Sie dieses Gerät wirklich aus dem Gerätepark entfernen?")) {
            setDeviceInstances(prev => prev.filter(d => d.id !== id));
        }
    }

    const openStatusModal = (instance: DeviceInstance) => {
        setSelectedInstanceForStatus(instance);
        setStatusModalReason(instance.notTestableReason || 'NOT_FOUND');
        setStatusModalNotes(instance.statusNotes || '');
        setIsStatusModalOpen(true);
    };

    const closeStatusModal = () => {
        setIsStatusModalOpen(false);
        setSelectedInstanceForStatus(null);
    };

    const handleSaveStatus = () => {
        if (!selectedInstanceForStatus) return;

        setDeviceInstances(prev => prev.map(inst => 
            inst.id === selectedInstanceForStatus.id 
            ? { 
                ...inst, 
                status: 'NOT_TESTABLE', 
                notTestableReason: statusModalReason, 
                statusNotes: statusModalReason === 'OTHER' ? statusModalNotes : '' 
              }
            : inst
        ));

        closeStatusModal();
    };

    const handleResetStatus = (instanceId: string) => {
        setDeviceInstances(prev => prev.map(inst => 
            inst.id === instanceId
            ? { 
                ...inst, 
                status: 'READY_FOR_TEST', 
                notTestableReason: undefined,
                statusNotes: undefined
              }
            : inst
        ));
    };


    // Create maps for resolving IDs to names
    const customerMap = useMemo(() => customers.reduce((acc, customer) => ({ ...acc, [customer.id]: customer }), {} as Record<string, Customer>), [customers]);
    const managedDeviceMap = useMemo(() => managedDevices.reduce((acc, device) => ({ ...acc, [device.id]: device }), {} as Record<string, ManagedDevice>), [managedDevices]);
    const manufacturerMap = useMemo(() => manufacturers.reduce((map, m) => ({ ...map, [m.id]: m.name }), {} as Record<string, string>), [manufacturers]);
    const categoryMap = useMemo(() => deviceCategories.reduce((map, c) => ({ ...map, [c.id]: c.name }), {} as Record<string, string>), [deviceCategories]);
    const typeMap = useMemo(() => deviceTypes.reduce((map, t) => ({ ...map, [t.id]: t.name }), {} as Record<string, string>), [deviceTypes]);

    const filteredInstances = useMemo(() => {
        if (!searchTerm) return deviceInstances;
        const lowercasedFilter = searchTerm.toLowerCase();
        
        return deviceInstances.filter(instance => {
             const managedDevice = managedDeviceMap[instance.managedDeviceId];
             const customer = customerMap[instance.customerId];

             return (
                instance.serialNumber.toLowerCase().includes(lowercasedFilter) ||
                instance.inventoryNumber.toLowerCase().includes(lowercasedFilter) ||
                (instance.orderNumber && instance.orderNumber.toLowerCase().includes(lowercasedFilter)) ||
                (customer && customer.name.toLowerCase().includes(lowercasedFilter)) ||
                (managedDevice && manufacturerMap[managedDevice.manufacturerId]?.toLowerCase().includes(lowercasedFilter)) ||
                (managedDevice && typeMap[managedDevice.typeId]?.toLowerCase().includes(lowercasedFilter))
             )
        });
    }, [searchTerm, deviceInstances, customerMap, managedDeviceMap, manufacturerMap, typeMap]);

    const devicesByCustomerAndOrder = useMemo(() => {
        return filteredInstances.reduce((acc, instance) => {
            const customerId = instance.customerId;
            const orderNumber = instance.orderNumber || 'Ohne Auftragsnummer'; 
    
            if (!acc[customerId]) {
                acc[customerId] = {};
            }
            if (!acc[customerId][orderNumber]) {
                acc[customerId][orderNumber] = [];
            }
            acc[customerId][orderNumber].push(instance);
            return acc;
        }, {} as Record<string, Record<string, DeviceInstance[]>>);
    }, [filteredInstances]);

    const getTemplateName = (template: ManagedDevice) => {
        const manufacturer = manufacturerMap[template.manufacturerId] || 'N/A';
        const type = typeMap[template.typeId] || 'N/A';
        return `${manufacturer} ${type}`;
    }
    
    const handleOrderExport = (orderNumberToExport: string) => {
        const instancesForOrder = deviceInstances.filter(instance => (instance.orderNumber || 'Ohne Auftragsnummer') === orderNumberToExport);
        
        if (instancesForOrder.length === 0) {
            alert("Für diesen Auftrag gibt es keine Geräte zum Exportieren.");
            return;
        }

        const reportsBySerial = archivedReports.reduce((acc, report) => {
            const sn = report.deviceInfo.serialNumber;
            if (!acc[sn] || new Date(report.timestamp) > new Date(acc[sn].timestamp)) {
                acc[sn] = report;
            }
            return acc;
        }, {} as Record<string, ArchivedReport>);


        const exportData = instancesForOrder.map(instance => {
            const customer = customerMap[instance.customerId];
            const managedDevice = managedDeviceMap[instance.managedDeviceId];
            
            if (!customer || !managedDevice) return null;
            
            const manufacturer = manufacturerMap[managedDevice.manufacturerId];
            const category = categoryMap[managedDevice.categoryId];
            const type = typeMap[managedDevice.typeId];

            let status = 'Noch nicht geprüft';
            const latestReport = reportsBySerial[instance.serialNumber];

            if (latestReport) {
                status = `Geprüft am ${new Date(latestReport.timestamp).toLocaleDateString('de-DE')}`;
            } else if (instance.status === 'NOT_TESTABLE') {
                let reason = '';
                switch (instance.notTestableReason) {
                    case 'NOT_FOUND': reason = 'Gerät nicht auffindbar'; break;
                    case 'OUT_OF_ORDER': reason = 'Gerät außer Betrieb'; break;
                    case 'OTHER': reason = `Sonstiges: ${instance.statusNotes || 'k.A.'}`; break;
                    default: reason = instance.notTestableReason || ''; break;
                }
                status = `Nicht geprüft (${reason})`;
            }
            
            return {
                'Auftragsnummer': instance.orderNumber || '',
                'Kunde': customer.name,
                'Status': status,
                'Hersteller': manufacturer,
                'Geräteart': category,
                'Gerätetyp': type,
                'Seriennummer': instance.serialNumber,
                'Inventarnummer': instance.inventoryNumber || '',
                'Standort': instance.location || '',
                'Raum': instance.room || '',
                'Prüfart': instance.testType || '',
                'Prüfintervall': instance.testInterval || '',
            };
        }).filter(Boolean);
        
        downloadCSV(exportData as Record<string, any>[], `export_auftrag_${orderNumberToExport.replace(/\s+/g, '_')}`);
    }

    const handleGlobalExport = () => {
        const exportData = deviceInstances.map(instance => {
            const customer = customerMap[instance.customerId];
            const managedDevice = managedDeviceMap[instance.managedDeviceId];
            
            if (!customer || !managedDevice) return null;
            
            const manufacturer = manufacturerMap[managedDevice.manufacturerId];
            const category = categoryMap[managedDevice.categoryId];
            const type = typeMap[managedDevice.typeId];
            const protocol = protocols.find(p => p.id === managedDevice.protocolId);
            
            return {
                'Auftragsnummer': instance.orderNumber || '',
                'Kunde': customer.name,
                'Hersteller': manufacturer,
                'Geräteart': category,
                'Gerätetyp': type,
                'Seriennummer': instance.serialNumber,
                'Inventarnummer': instance.inventoryNumber || '',
                'Standort': instance.location || '',
                'Raum': instance.room || '',
                'Prüfart': instance.testType || '',
                'Prüfintervall': instance.testInterval || '',
                'Prüfprotokoll': protocol ? protocol.name : '',
                'Status': instance.status === 'NOT_TESTABLE' ? 'Nicht prüfbar' : 'Bereit zur Prüfung',
                'Statusgrund': instance.notTestableReason || '',
                'Statusnotizen': instance.statusNotes || '',
            };
        }).filter(Boolean);

        if (exportData.length === 0) {
            alert("Keine Daten zum Exportieren vorhanden.");
            return;
        }

        downloadCSV(exportData as Record<string, any>[], 'geraetepark_export');
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            handleFileUpload<any>(
                file,
                (data) => {
                    if (!data || data.length === 0) {
                        alert("Importfehler: Die Datei scheint leer oder fehlerhaft zu sein.");
                        return;
                    }
                    
                    const customerNameToId = customers.reduce((map, c) => ({ ...map, [c.name.toLowerCase()]: c.id }), {} as Record<string, string>);
                    const manufacturerNameToId = manufacturers.reduce((map, m) => ({ ...map, [m.name.toLowerCase()]: m.id }), {} as Record<string, string>);
                    const categoryNameToId = deviceCategories.reduce((map, c) => ({ ...map, [c.name.toLowerCase()]: c.id }), {} as Record<string, string>);
                    const typeNameToId = deviceTypes.reduce((map, t) => ({ ...map, [t.name.toLowerCase()]: t.id }), {} as Record<string, string>);
                    
                    let addedCount = 0;
                    let skippedCount = 0;
                    let errorMessages: string[] = [];

                    const newInstances: DeviceInstance[] = [];
                    const newManagedDevices: ManagedDevice[] = [];
                    let currentManagedDevices = [...managedDevices];
                    const processedSerials = new Set(deviceInstances.map(d => d.serialNumber.toLowerCase()));

                    // Helper to get value from multiple possible keys
                    const getVal = (item: any, keys: string[]) => {
                        for (const key of keys) {
                            if (item[key] !== undefined && item[key] !== null) return String(item[key]).trim();
                        }
                        return '';
                    };

                    for (const [index, item] of data.entries()) {
                        const rowNum = index + 2;
                        
                        const customerName = getVal(item, ['Kunde', 'customer']);
                        const manufacturerName = getVal(item, ['Hersteller', 'manufacturer']);
                        const categoryName = getVal(item, ['Geräteart', 'device_category']);
                        const typeName = getVal(item, ['Gerätetyp', 'device_type']);
                        const serialNumber = getVal(item, ['Seriennummer', 'Seriennumm', 'serial_number', 'SN']);
                        const orderNumber = getVal(item, ['Auftragsnummer', 'Auftragsnr.', 'Auftragsnr', 'order_number']);
                        const inventoryNumber = getVal(item, ['Inventarnummer', 'Inventarnum', 'inventory_number', 'IN']);
                        const location = getVal(item, ['Standort', 'location']);
                        const room = getVal(item, ['Raum', 'room']);
                        const testType = getVal(item, ['Prüfart', 'test_type']);
                        const testInterval = getVal(item, ['Prüfintervall', 'test_interval']);
                        const status = getVal(item, ['Status', 'status']);
                        const statusReason = getVal(item, ['Statusgrund', 'statusReason']);
                        const statusNotes = getVal(item, ['Statusnotizen', 'statusNotes']);

                        if (!customerName && !manufacturerName && !categoryName && !typeName && !serialNumber) continue;

                        if (!customerName || !manufacturerName || !categoryName || !typeName || !serialNumber) {
                            errorMessages.push(`Zeile ${rowNum}: Pflichtfelder (Kunde, Hersteller, Art, Typ, SN) unvollständig.`);
                            continue;
                        }

                        const customerId = customerNameToId[customerName.toLowerCase()];
                        if (!customerId) {
                            errorMessages.push(`Zeile ${rowNum}: Kunde "${customerName}" nicht gefunden.`);
                            continue;
                        }

                        const manufacturerId = manufacturerNameToId[manufacturerName.toLowerCase()];
                        const categoryId = categoryNameToId[categoryName.toLowerCase()];
                        const typeId = typeNameToId[typeName.toLowerCase()];

                        if (!manufacturerId || !categoryId || !typeId) {
                             errorMessages.push(`Zeile ${rowNum}: Stammdaten (Hersteller, Art, Typ) für "${manufacturerName}", "${categoryName}", "${typeName}" nicht gefunden.`);
                             continue;
                        }
                        
                        const lowerSerial = serialNumber.toLowerCase();
                        if (processedSerials.has(lowerSerial)) {
                            skippedCount++;
                            continue;
                        }
                        processedSerials.add(lowerSerial);
                        
                        const protocolNameToId = protocols.reduce((map, p) => ({ ...map, [p.name.toLowerCase()]: p.id }), {} as Record<string, string>);
                        const protocolName = getVal(item, ['Protokoll', 'protocol', 'Prüfprotokoll']);
                        const protocolId = protocolName ? protocolNameToId[protocolName.toLowerCase()] : undefined;

                        if (protocolName && !protocolId) {
                            errorMessages.push(`Zeile ${rowNum}: Protokoll "${protocolName}" nicht gefunden.`);
                            continue;
                        }

                        let managedDevice = currentManagedDevices.find(d =>
                            d.manufacturerId === manufacturerId &&
                            d.categoryId === categoryId &&
                            d.typeId === typeId
                        );
                        
                        if (!managedDevice) {
                            const newManagedDevice: ManagedDevice = { id: crypto.randomUUID(), manufacturerId, categoryId, typeId, protocolId };
                            newManagedDevices.push(newManagedDevice);
                            currentManagedDevices.push(newManagedDevice);
                            managedDevice = newManagedDevice;
                        }
                        
                        const instanceToAdd: DeviceInstance = {
                            id: crypto.randomUUID(),
                            customerId,
                            managedDeviceId: managedDevice.id,
                            serialNumber,
                            inventoryNumber: inventoryNumber,
                            orderNumber: orderNumber || undefined,
                            location: location,
                            room: room,
                            testType: testType as any || undefined,
                            testInterval: testInterval as any || undefined,
                            status: status === 'Nicht prüfbar' ? 'NOT_TESTABLE' : 'READY_FOR_TEST',
                            notTestableReason: statusReason as any || undefined,
                            statusNotes: statusNotes || undefined,
                        };
                        newInstances.push(instanceToAdd);
                        addedCount++;
                    }
                    
                    if (newManagedDevices.length > 0) setManagedDevices(prev => [...prev, ...newManagedDevices]);
                    if (newInstances.length > 0) setDeviceInstances(prev => [...prev, ...newInstances]);

                    let summary = `Import abgeschlossen: ${addedCount} neue${addedCount === 1 ? 's' : ''} Gerät hinzugefügt.`;
                    if (skippedCount > 0) summary += ` ${skippedCount} Duplikat${skippedCount === 1 ? '' : 'e'} (gleiche SN) übersprungen.`;
                    if (errorMessages.length > 0) {
                        summary += `\n\nFehler:\n${errorMessages.slice(0, 5).join('\n')}`;
                        if(errorMessages.length > 5) summary += `\n... und ${errorMessages.length - 5} weitere Fehler.`
                    }
                    alert(summary);
                },
                (error) => alert(`Importfehler: ${error}`)
            );
        }
        if (event.target) event.target.value = '';
    };

    const naturalSort = (a: string, b: string) => {
      return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
    };

    return (
    <div>
        <div className="flex justify-between items-center mb-6 gap-4 flex-wrap">
            <h1 className="text-3xl font-bold text-brand-black">Prüfung erfassen</h1>
            <div className="flex items-center gap-2">
                <div className="flex-grow max-w-xs">
                    <input
                        type="text"
                        placeholder="Gerätepark durchsuchen..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={inputStyle}
                    />
                </div>
                 <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv,.xls,.xlsx" />
                <button onClick={handleImportClick} className="flex items-center gap-2 bg-white border border-gray-300 text-black font-bold py-2 px-4 rounded-md hover:bg-gray-100 transition-colors">
                    <ArrowUpTrayIcon className="w-5 h-5" />
                    <span>Import</span>
                </button>
                <button onClick={handleGlobalExport} className="flex items-center gap-2 bg-brand-black text-white font-bold py-2 px-4 rounded-md hover:bg-brand-black/80 transition-colors">
                    <ArrowDownTrayIcon className="w-5 h-5" />
                    <span>Export</span>
                </button>
                <button onClick={() => setShowForm(prev => !prev)} className="flex items-center gap-2 bg-brand-orange text-white font-bold py-2 px-4 rounded-md hover:bg-brand-orange-dark transition-colors">
                    <PlusIcon className="w-5 h-5" />
                    <span>Neues Gerät</span>
                </button>
            </div>
        </div>

        {showForm && (
            <div className="bg-white p-6 rounded-lg shadow-md mb-8 animate-fade-in">
                <h2 className="text-xl font-semibold mb-4 text-brand-black">Neues Gerät zum Park hinzufügen</h2>
                <form onSubmit={handleAddInstance} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                    <select value={newInstance.customerId} onChange={e => setNewInstance({...newInstance, customerId: e.target.value})} className={inputStyle} required>
                        <option value="">Kunde wählen...</option>
                        {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                     <select value={newInstance.manufacturerId} onChange={e => setNewInstance({...newInstance, manufacturerId: e.target.value})} className={inputStyle} required>
                        <option value="">Hersteller wählen...</option>
                        {manufacturers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                     <select value={newInstance.categoryId} onChange={e => setNewInstance({...newInstance, categoryId: e.target.value})} className={inputStyle} required>
                        <option value="">Geräteart wählen...</option>
                        {deviceCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                     <select value={newInstance.typeId} onChange={e => setNewInstance({...newInstance, typeId: e.target.value})} className={inputStyle} required>
                        <option value="">Gerätetyp wählen...</option>
                        {deviceTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>

                    <input value={newInstance.serialNumber} onChange={e => setNewInstance({...newInstance, serialNumber: e.target.value})} placeholder="Seriennummer *" className={inputStyle} required />
                    <input value={newInstance.inventoryNumber} onChange={e => setNewInstance({...newInstance, inventoryNumber: e.target.value})} placeholder="Inventarnummer" className={inputStyle} />
                    <input value={newInstance.orderNumber} onChange={e => setNewInstance({...newInstance, orderNumber: e.target.value})} placeholder="Auftragsnr." className={inputStyle} />
                    <input value={newInstance.location} onChange={e => setNewInstance({...newInstance, location: e.target.value})} placeholder="Standort" className={inputStyle} />
                    <input value={newInstance.room} onChange={e => setNewInstance({...newInstance, room: e.target.value})} placeholder="Raum" className={inputStyle} />

                    <select value={newInstance.testType} onChange={e => setNewInstance({...newInstance, testType: e.target.value})} className={inputStyle}>
                        <option value="">Prüfart wählen...</option>
                        <option value="STK">STK</option>
                        <option value="MTK">MTK</option>
                        <option value="DGUV V3">DGUV V3</option>
                        <option value="Inspektion">Inspektion</option>
                    </select>
                    <select value={newInstance.testInterval} onChange={e => setNewInstance({...newInstance, testInterval: e.target.value})} className={inputStyle}>
                        <option value="">Prüfintervall wählen...</option>
                        <option value="6 Monate">6 Monate</option>
                        <option value="1 Jahr">1 Jahr</option>
                        <option value="2 Jahre">2 Jahre</option>
                        <option value="3 Jahre">3 Jahre</option>
                    </select>
                    <select value={newInstance.protocolId} onChange={e => setNewInstance({...newInstance, protocolId: e.target.value})} className={`${inputStyle} lg:col-span-1`}>
                        <option value="">Protokoll wählen (optional)...</option>
                        {protocols.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    
                    <div className="lg:col-span-4 flex justify-end gap-4 mt-2">
                         <button type="button" onClick={() => setShowForm(false)} className="bg-gray-200 py-2 px-4 rounded-md text-black">Abbrechen</button>
                         <button type="submit" className="bg-green-600 text-white py-2 px-4 rounded-md">Gerät speichern</button>
                    </div>
                </form>
            </div>
        )}

        <div className="space-y-4">
            {Object.keys(devicesByCustomerAndOrder).length > 0 ? Object.keys(devicesByCustomerAndOrder).map(customerId => {
                const customer = customerMap[customerId];
                if (!customer) return null;
                const orders = devicesByCustomerAndOrder[customerId];
                const isCustomerExpanded = expandedItems[`customer-${customerId}`];

                return (
                    <div key={customerId} className="bg-white rounded-lg shadow-md overflow-hidden">
                        <div 
                            onClick={() => toggleExpand(`customer-${customerId}`)}
                            className="p-4 flex justify-between items-center cursor-pointer hover:bg-gray-50 transition-colors"
                        >
                            <h2 className="text-xl font-bold text-brand-black flex items-center gap-3">
                               <UserGroupIcon className="w-6 h-6 text-brand-gray-dark" />
                               {customer.name}
                            </h2>
                            <ChevronDownIcon className={`w-6 h-6 text-gray-500 transition-transform ${isCustomerExpanded ? 'rotate-180' : ''}`} />
                        </div>

                        {isCustomerExpanded && (
                            <div className="px-6 pb-6 pt-2 border-t border-gray-200 animate-fade-in space-y-4">
                                {Object.keys(orders).sort(naturalSort).map(orderNumber => {
                                    const instances = orders[orderNumber];
                                    const orderKey = `order-${customerId}-${orderNumber}`;
                                    const isOrderExpanded = expandedItems[orderKey] !== false; // Default to true

                                    return (
                                        <div key={orderKey} className="bg-gray-50 rounded-lg overflow-hidden border border-gray-200">
                                            <div
                                                onClick={() => toggleExpand(orderKey)}
                                                className="p-3 flex justify-between items-center cursor-pointer hover:bg-gray-100"
                                            >
                                                 <h3 className="text-lg font-semibold text-gray-700 flex items-center gap-3">
                                                   <ClipboardDocumentListIcon className="w-5 h-5 text-gray-500" />
                                                   {orderNumber}
                                                 </h3>
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleOrderExport(orderNumber);
                                                        }}
                                                        className="flex items-center gap-1.5 bg-white border border-gray-300 text-black text-xs font-bold py-1 px-2.5 rounded-md hover:bg-gray-100 transition-colors"
                                                        title={`Geräte für Auftrag ${orderNumber} exportieren`}
                                                    >
                                                        <ArrowDownTrayIcon className="w-4 h-4" />
                                                        <span>Export</span>
                                                    </button>
                                                    <ChevronDownIcon className={`w-5 h-5 text-gray-500 transition-transform ${isOrderExpanded ? 'rotate-180' : ''}`} />
                                                </div>
                                            </div>
                                            {isOrderExpanded && (
                                                <div className="p-4 border-t border-gray-200 space-y-3">
                                                    {instances.map(instance => {
                                                        const template = managedDeviceMap[instance.managedDeviceId];
                                                        if (!template) return <div key={instance.id} className="text-red-500">Gerätevorlage für Seriennummer {instance.serialNumber} gelöscht.</div>;
                                                        
                                                        const instanceStatus = instance.status || 'READY_FOR_TEST';
                                                        
                                                        return (
                                                            <div key={instance.id} className={`p-4 border rounded-md bg-white flex flex-col md:flex-row justify-between md:items-center gap-4 ${instanceStatus === 'NOT_TESTABLE' ? 'bg-yellow-50 border-yellow-300' : ''}`}>
                                                                <div className="flex-grow">
                                                                    <p className="font-bold text-lg text-brand-black">{getTemplateName(template)}</p>
                                                                    <p className="text-sm text-gray-600">{categoryMap[template.categoryId]}</p>
                                                                    <div className="flex gap-2 mt-2 text-xs flex-wrap">
                                                                        <span className="bg-gray-200 px-2 py-1 rounded-full text-black">SN: <strong>{instance.serialNumber}</strong></span>
                                                                        <span className="bg-gray-200 px-2 py-1 rounded-full text-black">IN: <strong>{instance.inventoryNumber || '-'}</strong></span>
                                                                        {instance.location && <span className="bg-gray-200 px-2 py-1 rounded-full text-black">Ort: <strong>{instance.location}{instance.room && `, ${instance.room}`}</strong></span>}
                                                                        {instance.testType && <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full font-semibold">{instance.testType}</span>}
                                                                        {instance.testInterval && <span className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full font-semibold">{instance.testInterval}</span>}
                                                                    </div>

                                                                    {instanceStatus === 'NOT_TESTABLE' && (
                                                                        <div className="mt-2 text-sm bg-yellow-100 text-yellow-800 p-2 rounded-md flex items-start gap-2 max-w-lg">
                                                                            <ExclamationTriangleIcon className="w-5 h-5 mt-0.5 flex-shrink-0"/>
                                                                            <div>
                                                                                <span className="font-bold">Nicht prüfbar:</span>
                                                                                <span className="ml-1">
                                                                                    {instance.notTestableReason === 'NOT_FOUND' && 'Gerät nicht auffindbar'}
                                                                                    {instance.notTestableReason === 'OUT_OF_ORDER' && 'Gerät außer Betrieb'}
                                                                                    {instance.notTestableReason === 'OTHER' && `Sonstiges: ${instance.statusNotes || 'Keine Notiz'}`}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                    )}

                                                                </div>
                                                                <div className="flex gap-2 self-end md:self-center flex-shrink-0">
                                                                    <button onClick={() => handleDeleteInstance(instance.id)} className="text-red-500 hover:text-red-700 p-2 rounded-md hover:bg-red-100">
                                                                        <TrashIcon className="w-5 h-5"/>
                                                                    </button>
                                                                    {instanceStatus === 'READY_FOR_TEST' ? (
                                                                        <>
                                                                            <button onClick={() => openStatusModal(instance)} className="flex items-center gap-2 bg-yellow-500 text-white font-bold py-2 px-4 rounded-md hover:bg-yellow-600 transition-colors text-sm">
                                                                                <ExclamationTriangleIcon className="w-5 h-5"/>
                                                                                <span>Nicht geprüft</span>
                                                                            </button>
                                                                            <button onClick={() => onStartInspection(instance)} className="flex items-center gap-2 bg-green-600 text-white font-bold py-2 px-4 rounded-md hover:bg-green-700 transition-colors">
                                                                                <WrenchScrewdriverIcon className="w-5 h-5"/>
                                                                                <span>Prüfung starten</span>
                                                                            </button>
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <button onClick={() => handleResetStatus(instance.id)} className="flex items-center gap-2 bg-gray-500 text-white font-bold py-2 px-4 rounded-md hover:bg-gray-600 transition-colors text-sm">
                                                                                <ArrowPathIcon className="w-5 h-5"/>
                                                                                <span>Status zurücksetzen</span>
                                                                            </button>
                                                                            <button disabled className="flex items-center gap-2 bg-gray-300 text-gray-500 font-bold py-2 px-4 rounded-md cursor-not-allowed">
                                                                                <WrenchScrewdriverIcon className="w-5 h-5"/>
                                                                                <span>Prüfung starten</span>
                                                                            </button>
                                                                        </>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        )
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )
            }) : (
                 <div className="text-center py-16 text-gray-500 bg-white rounded-lg shadow-md">
                    <WrenchScrewdriverIcon className="w-16 h-16 mx-auto text-gray-300 mb-4"/>
                    <h3 className="text-xl font-semibold">Der Gerätepark ist leer.</h3>
                    <p className="max-w-md mt-1 mx-auto">{searchTerm ? `Keine Geräte für "${searchTerm}" gefunden.` : "Fügen Sie ein neues Gerät hinzu, um eine Prüfung zu starten. Sie benötigen dafür mindestens einen angelegten Kunden und Stammdaten wie Hersteller etc."}</p>
                </div>
            )}
        </div>

        {isStatusModalOpen && selectedInstanceForStatus && (
            <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-6">
                <h3 className="text-xl font-bold text-brand-black mb-4">Status für Gerät setzen</h3>
                <p className="text-sm text-gray-500 mb-4">SN: {selectedInstanceForStatus.serialNumber}</p>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Grund für "Nicht prüfbar"</label>
                        <select 
                            value={statusModalReason} 
                            onChange={e => setStatusModalReason(e.target.value as NotTestableReason)} 
                            className={`${inputStyle} mt-1`}
                        >
                            <option value="NOT_FOUND">Gerät nicht auffindbar</option>
                            <option value="OUT_OF_ORDER">Gerät außer Betrieb</option>
                            <option value="OTHER">Sonstiges</option>
                        </select>
                    </div>
                    {statusModalReason === 'OTHER' && (
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Notizen</label>
                            <textarea
                                value={statusModalNotes}
                                onChange={e => setStatusModalNotes(e.target.value)}
                                className={`${inputStyle} mt-1`}
                                rows={3}
                                placeholder="Zusätzliche Informationen..."
                            />
                        </div>
                    )}
                </div>
                <div className="flex justify-end gap-4 mt-6">
                <button type="button" onClick={closeStatusModal} className="bg-gray-200 text-gray-800 font-bold py-2 px-4 rounded-md hover:bg-gray-300">
                    Abbrechen
                </button>
                <button type="button" onClick={handleSaveStatus} className="bg-brand-orange text-white font-bold py-2 px-4 rounded-md hover:bg-brand-orange-dark">
                    Status speichern
                </button>
                </div>
            </div>
            </div>
        )}

    </div>
    );
};

export default DeviceInstanceView;