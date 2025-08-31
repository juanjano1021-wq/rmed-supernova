import React, { useState, useRef } from 'react';
import { Customer, DeviceInstance, User } from '../types';
import { TrashIcon, UserGroupIcon, ArrowDownTrayIcon, ArrowUpTrayIcon } from './IconComponents';
import { downloadCSV, handleFileUpload } from '../services/csvUtils';

interface CustomerManagementViewProps {
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  deviceInstances: DeviceInstance[];
  setDeviceInstances: React.Dispatch<React.SetStateAction<DeviceInstance[]>>;
  currentUser: User;
}

const CustomerManagementView: React.FC<CustomerManagementViewProps> = ({ customers, setCustomers, deviceInstances, setDeviceInstances, currentUser }) => {
  const initialCustomerState = { name: '', street: '', houseNumber: '', zip: '', city: '', phone: '', contactPerson: '' };
  const [newCustomer, setNewCustomer] = useState(initialCustomerState);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [deleteConfirmMessage, setDeleteConfirmMessage] = useState('');

  const inputStyle = "w-full px-3 py-2 border-transparent rounded-md bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange";
  const isAdmin = currentUser.name === 'admin';

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCustomer.name && newCustomer.city) {
      setCustomers(prev => [...prev, { ...newCustomer, id: crypto.randomUUID() }]);
      setNewCustomer(initialCustomerState);
    }
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;

    const usedSelectedIds = new Set(selectedIds.filter(id => deviceInstances.some(d => d.customerId === id)));
    
    if (!isAdmin && usedSelectedIds.size > 0) {
        alert("Einige der ausgewählten Kunden haben noch zugeordnete Geräte im Gerätepark und können nicht gelöscht werden.");
        return;
    }

    const affectedDevicesCount = deviceInstances.filter(d => selectedIds.includes(d.customerId)).length;
    let confirmMessage = `Möchten Sie die ${selectedIds.length} ausgewählte(n) Kunde(n) wirklich löschen?`;

    if (isAdmin && usedSelectedIds.size > 0) {
        confirmMessage = `Sie haben ${selectedIds.length} Kunde(n) ausgewählt. Davon hat/haben ${usedSelectedIds.size} noch ${affectedDevicesCount} Gerät(e) im Gerätepark.\n\nWenn Sie fortfahren, werden die ausgewählten Kunden UND alle ihre zugehörigen Geräte gelöscht. Fortfahren?`;
    }

    setDeleteConfirmMessage(confirmMessage);
    setIsDeleteConfirmOpen(true);
  };

  const handleConfirmDeletion = () => {
    if (isAdmin) {
        setDeviceInstances(prev => prev.filter(d => !selectedIds.includes(d.customerId)));
    }
    setCustomers(prev => prev.filter(c => !selectedIds.includes(c.id)));
    setSelectedIds([]);
    setIsDeleteConfirmOpen(false);
    setDeleteConfirmMessage('');
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
        setSelectedIds(customers.map(c => c.id));
    } else {
        setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: string) => {
      setSelectedIds(prev => 
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
  };


  const handleExport = () => {
    const exportData = customers.map(c => ({
        'Kundenname / Firma': c.name,
        'Straße': c.street,
        'Hausnummer': c.houseNumber,
        'PLZ': c.zip,
        'Ort': c.city,
        'Telefon': c.phone,
        'Ansprechpartner': c.contactPerson
    }));
    downloadCSV(exportData, 'kunden_export');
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

          const getVal = (item: any, keys: string[]) => {
            for (const key of keys) {
                if (item[key] !== undefined && item[key] !== null) return String(item[key]).trim();
            }
            return '';
          };
          
          const importedCustomers = data.map((item: any) => {
            let street = getVal(item, ['Straße', 'strasse', 'Street']);
            let houseNumber = getVal(item, ['Hausnummer', 'hausnummer', 'House Number', 'Nr.']);
            const streetCombined = getVal(item, ['Straße & Hausnummer']);

            if (streetCombined && !street) {
                const match = streetCombined.match(/^(.*[^\d\s])\s*([\d\s/a-zA-Z.-]+)$/);
                if (match) {
                    street = match[1].trim();
                    houseNumber = match[2].trim();
                } else {
                    street = streetCombined;
                }
            }

            const customer: Omit<Customer, 'id'> = {
              name: getVal(item, ['Kundenname / Firma', 'Kundenname', 'Firma', 'name']),
              street,
              houseNumber,
              zip: getVal(item, ['PLZ', 'plz']),
              city: getVal(item, ['Ort', 'ort']),
              phone: getVal(item, ['Telefon', 'phone']),
              contactPerson: getVal(item, ['Ansprechpartner', 'contactPerson']),
            };
            return customer;
          }).filter(c => c.name && c.name.trim() !== '');

          if (importedCustomers.length === 0) {
            alert("Keine gültigen Kundendaten in der Datei gefunden.");
            return;
          }
          
          let addedCount = 0;
          let duplicateCount = 0;

          setCustomers(prev => {
            const existingNames = new Set(prev.map(p => p.name.toLowerCase()));
            const newCustomers = [...prev];
            const processedInFile = new Set<string>();

            for (const customer of importedCustomers) {
              const lowerName = customer.name.toLowerCase();
              if (!existingNames.has(lowerName) && !processedInFile.has(lowerName)) {
                newCustomers.push({ ...customer, id: crypto.randomUUID() });
                existingNames.add(lowerName);
                processedInFile.add(lowerName);
                addedCount++;
              } else {
                duplicateCount++;
              }
            }
            return newCustomers;
          });

          alert(`Import abgeschlossen: ${addedCount} neue${addedCount === 1 ? 'r' : ''} Kunde hinzugefügt. ${duplicateCount} Duplikat${duplicateCount === 1 ? '' : 'e'} wurde${duplicateCount === 1 ? 'n' : ''} ignoriert.`);
        },
        (error) => alert(`Importfehler: ${error}`)
      );
    }
    if (event.target) {
      event.target.value = '';
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6 gap-4 flex-wrap">
        <h1 className="text-3xl font-bold text-brand-black">Kundenverwaltung</h1>
        <div className="flex gap-2">
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv,.xls,.xlsx" />
            <button onClick={handleImportClick} className="flex items-center gap-2 bg-white border border-gray-300 text-black font-bold py-2 px-4 rounded-md hover:bg-gray-100 transition-colors">
                <ArrowUpTrayIcon className="w-5 h-5" />
                <span>Import</span>
            </button>
            <button onClick={handleExport} className="flex items-center gap-2 bg-brand-black text-white font-bold py-2 px-4 rounded-md hover:bg-brand-black/80 transition-colors">
                <ArrowDownTrayIcon className="w-5 h-5" />
                <span>Export</span>
            </button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <form onSubmit={handleAddCustomer} className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4 text-brand-black">Neuen Kunden anlegen</h2>
            <div className="space-y-4">
              <input value={newCustomer.name} onChange={e => setNewCustomer({ ...newCustomer, name: e.target.value })} placeholder="Kundenname / Firma" className={inputStyle} required />
              <div className="grid grid-cols-3 gap-2">
                 <input value={newCustomer.street} onChange={e => setNewCustomer({ ...newCustomer, street: e.target.value })} placeholder="Straße" className={`${inputStyle} col-span-2`} />
                 <input value={newCustomer.houseNumber} onChange={e => setNewCustomer({ ...newCustomer, houseNumber: e.target.value })} placeholder="Nr." className={inputStyle} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <input value={newCustomer.zip} onChange={e => setNewCustomer({ ...newCustomer, zip: e.target.value })} placeholder="PLZ" className={inputStyle} />
                <input value={newCustomer.city} onChange={e => setNewCustomer({ ...newCustomer, city: e.target.value })} placeholder="Ort" className={inputStyle} required />
              </div>
              <input value={newCustomer.phone} onChange={e => setNewCustomer({ ...newCustomer, phone: e.target.value })} placeholder="Telefon" className={inputStyle} />
              <input value={newCustomer.contactPerson} onChange={e => setNewCustomer({ ...newCustomer, contactPerson: e.target.value })} placeholder="Ansprechpartner (optional)" className={inputStyle} />
              <button type="submit" className="w-full bg-brand-orange text-white py-2 rounded-md hover:bg-brand-orange-dark transition-colors">Kunde speichern</button>
            </div>
          </form>
        </div>
        <div className="lg:col-span-2">
          <div className="bg-white p-6 rounded-lg shadow-md">
             <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-brand-black">Bestehende Kunden</h2>
                {selectedIds.length > 0 && (
                     <button
                        onClick={handleDeleteSelected}
                        className="flex items-center gap-2 bg-red-600 text-white font-bold py-2 px-4 rounded-md hover:bg-red-700 transition-colors"
                    >
                        <TrashIcon className="w-5 h-5" />
                        <span>Auswahl löschen ({selectedIds.length})</span>
                    </button>
                )}
            </div>
            <div className="space-y-3 max-h-[70vh] overflow-y-auto">
                 {customers.length > 0 && (
                    <div className="border-b pb-2 mb-2 flex items-center gap-4 px-4">
                        <input
                            type="checkbox"
                            id="select-all-customers"
                            onChange={handleSelectAll}
                            checked={customers.length > 0 && selectedIds.length === customers.length}
                            className="h-5 w-5 rounded border-gray-300 text-brand-orange focus:ring-brand-orange"
                        />
                        <label htmlFor="select-all-customers" className="font-semibold text-gray-600 cursor-pointer">Alle auswählen</label>
                    </div>
                )}
              {customers.length > 0 ? customers.map(c => {
                  const isUsed = deviceInstances.some(d => d.customerId === c.id);
                  const isSelected = selectedIds.includes(c.id);
                return (
                 <div key={c.id} className={`border rounded-md p-4 flex justify-between items-start transition-colors ${isSelected ? 'bg-orange-100 border-brand-orange' : 'bg-gray-50'}`}>
                   <div className="flex items-start gap-4 flex-grow cursor-pointer" onClick={() => handleSelectOne(c.id)}>
                     <input
                        type="checkbox"
                        id={`customer-${c.id}`}
                        checked={isSelected}
                        onChange={() => handleSelectOne(c.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="h-5 w-5 rounded border-gray-300 text-brand-orange focus:ring-brand-orange mt-1 flex-shrink-0"
                     />
                     <div className="flex-grow">
                        <p className="font-bold text-gray-800">{c.name}</p>
                        <p className="text-sm text-gray-600">{c.street || ''} {c.houseNumber || ''}</p>
                        <p className="text-sm text-gray-600">{c.zip || ''} {c.city || ''}</p>
                        <div className="mt-2 text-xs text-gray-500 space-y-1">
                            {c.phone && <p>Tel: {c.phone}</p>}
                            {c.contactPerson && <p>Kontakt: {c.contactPerson}</p>}
                        </div>
                     </div>
                   </div>
                   {isUsed && (
                        <span title="Dieser Kunde hat Geräte im Gerätepark." className="text-xs font-bold text-orange-800 bg-orange-200 px-2 py-1 rounded-full flex-shrink-0">In Verwendung</span>
                   )}
                </div>
              )}) : (
                <div className="text-center py-10 text-gray-500">
                    <UserGroupIcon className="w-12 h-12 mx-auto text-gray-300 mb-2"/>
                    <p>Noch keine Kunden angelegt.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
       {isDeleteConfirmOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-brand-black mb-4">Löschung bestätigen</h3>
            <p className="text-gray-600 mb-6 whitespace-pre-wrap">{deleteConfirmMessage}</p>
            <div className="flex justify-end gap-4">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteConfirmOpen(false);
                  setDeleteConfirmMessage('');
                }}
                className="bg-gray-200 text-gray-800 font-bold py-2 px-4 rounded-md hover:bg-gray-300"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={handleConfirmDeletion}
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
};

export default CustomerManagementView;