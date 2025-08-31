import React, { useState, useRef } from 'react';
import { DeviceCategory, ManagedDevice, User } from '../types';
import { TrashIcon, ShapesIcon, ArrowDownTrayIcon, ArrowUpTrayIcon } from './IconComponents';
import { downloadCSV, handleFileUpload } from '../services/csvUtils';

interface DeviceCategoryManagementViewProps {
  deviceCategories: DeviceCategory[];
  setDeviceCategories: React.Dispatch<React.SetStateAction<DeviceCategory[]>>;
  managedDevices: ManagedDevice[];
  setManagedDevices: React.Dispatch<React.SetStateAction<ManagedDevice[]>>;
  currentUser: User;
}

const DeviceCategoryManagementView: React.FC<DeviceCategoryManagementViewProps> = ({ deviceCategories, setDeviceCategories, managedDevices, setManagedDevices, currentUser }) => {
  const [name, setName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [deleteConfirmMessage, setDeleteConfirmMessage] = useState('');

  const inputStyle = "w-full px-3 py-2 border-transparent rounded-md bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange";
  const isAdmin = currentUser.name === 'admin';

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim() && !deviceCategories.some(c => c.name.toLowerCase() === name.trim().toLowerCase())) {
      setDeviceCategories(prev => [...prev, { id: crypto.randomUUID(), name: name.trim() }]);
      setName('');
    } else {
        alert("Name darf nicht leer sein oder existiert bereits.");
    }
  };
  
  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;

    const usedSelectedIds = new Set(selectedIds.filter(id => managedDevices.some(d => d.categoryId === id)));
    
    if (!isAdmin && usedSelectedIds.size > 0) {
        alert("Einige der ausgewählten Gerätearten werden in Gerätevorlagen verwendet und können nicht gelöscht werden. Bitte heben Sie die Auswahl für diese Einträge auf.");
        return;
    }

    const affectedTemplatesCount = managedDevices.filter(d => selectedIds.includes(d.categoryId)).length;
    let confirmMessage = `Möchten Sie die ${selectedIds.length} ausgewählte(n) Geräteart(en) wirklich löschen?`;

    if (isAdmin && usedSelectedIds.size > 0) {
        confirmMessage = `Sie haben ${selectedIds.length} Geräteart(en) ausgewählt. Davon wird/werden ${usedSelectedIds.size} in ${affectedTemplatesCount} Gerätevorlage(n) verwendet.\n\nWenn Sie fortfahren, werden die ausgewählten Gerätearten UND alle zugehörigen Vorlagen gelöscht. Fortfahren?`;
    }

    setDeleteConfirmMessage(confirmMessage);
    setIsDeleteConfirmOpen(true);
  };

  const handleConfirmDeletion = () => {
    setDeviceCategories(prev => prev.filter(c => !selectedIds.includes(c.id)));
    
    if (isAdmin) {
         setManagedDevices(prev => prev.filter(d => !selectedIds.includes(d.categoryId)));
    }
    
    setSelectedIds([]);
    setIsDeleteConfirmOpen(false);
    setDeleteConfirmMessage('');
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
        setSelectedIds(deviceCategories.map(c => c.id));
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
    const exportData = deviceCategories.map(({ name }) => ({ 'Geräteart': name }));
    downloadCSV(exportData, 'geraetearten_export');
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

          const firstItem = data[0];
          if (!firstItem) {
            alert("Importfehler: Keine Datenzeilen in der Datei gefunden.");
            return;
          }

          const headerKey = Object.keys(firstItem)[0];
          if (!headerKey) {
            alert("Importfehler: Konnte keine Spaltenüberschrift finden.");
            return;
          }

          const importedNames = data
            .map((item: any) => String(item[headerKey] || '').trim())
            .filter(name => name !== '');

          if (importedNames.length === 0) {
            alert("Keine gültigen Gerätenamen in der Datei gefunden.");
            return;
          }

          let addedCount = 0;
          let duplicateCount = 0;

          setDeviceCategories(prev => {
            const existingNames = new Set(prev.map(c => c.name.toLowerCase()));
            const newCategories = [...prev];
            const processedInFile = new Set<string>();

            for (const name of importedNames) {
              const lowerName = name.toLowerCase();
              if (!existingNames.has(lowerName) && !processedInFile.has(lowerName)) {
                newCategories.push({ id: crypto.randomUUID(), name });
                existingNames.add(lowerName);
                processedInFile.add(lowerName);
                addedCount++;
              } else {
                duplicateCount++;
              }
            }
            return newCategories;
          });

          alert(`Import abgeschlossen: ${addedCount} neue Geräteart${addedCount === 1 ? '' : 'en'} hinzugefügt. ${duplicateCount} Duplikat${duplicateCount === 1 ? '' : 'e'} wurde${duplicateCount === 1 ? 'n' : ''} ignoriert.`);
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
        <h1 className="text-3xl font-bold text-brand-black">Gerätearten verwalten</h1>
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
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <form onSubmit={handleAddItem} className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4 text-brand-black">Neue Geräteart anlegen</h2>
            <div className="space-y-4">
              <input value={name} onChange={e => setName(e.target.value)} placeholder="Name der Geräteart (z.B. Monitoring)" className={inputStyle} required />
              <button type="submit" className="w-full bg-brand-orange text-white py-2 rounded-md hover:bg-brand-orange-dark transition-colors">Geräteart speichern</button>
            </div>
          </form>
        </div>
        <div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-brand-black">Bestehende Gerätearten</h2>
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
                {deviceCategories.length > 0 && (
                     <div className="border-b pb-2 mb-2 flex items-center gap-4 px-4">
                        <input
                            type="checkbox"
                            id="select-all-categories"
                            onChange={handleSelectAll}
                            checked={deviceCategories.length > 0 && selectedIds.length === deviceCategories.length}
                            className="h-5 w-5 rounded border-gray-300 text-brand-orange focus:ring-brand-orange"
                        />
                        <label htmlFor="select-all-categories" className="font-semibold text-gray-600 cursor-pointer">Alle auswählen</label>
                    </div>
                )}
              {deviceCategories.length > 0 ? deviceCategories.map(c => {
                    const isUsed = managedDevices.some(d => d.categoryId === c.id);
                    const isSelected = selectedIds.includes(c.id);
                    return (
                        <div key={c.id} className={`border rounded-md p-4 flex justify-between items-center transition-colors ${isSelected ? 'bg-orange-100 border-brand-orange' : 'bg-gray-50'}`}>
                            <div className="flex items-center gap-4 flex-grow">
                               <input
                                  type="checkbox"
                                  id={`category-${c.id}`}
                                  checked={isSelected}
                                  onChange={() => handleSelectOne(c.id)}
                                  className="h-5 w-5 rounded border-gray-300 text-brand-orange focus:ring-brand-orange"
                               />
                               <label htmlFor={`category-${c.id}`} className="font-bold text-gray-800 cursor-pointer flex-grow">
                                  {c.name}
                               </label>
                            </div>
                           {isUsed && (
                                <span title="Wird in Gerätevorlagen verwendet" className="text-xs font-bold text-orange-800 bg-orange-200 px-2 py-1 rounded-full">In Verwendung</span>
                           )}
                        </div>
                    );
                }) : (
                <div className="text-center py-10 text-gray-500">
                    <ShapesIcon className="w-12 h-12 mx-auto text-gray-300 mb-2"/>
                    <p>Noch keine Gerätearten angelegt.</p>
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

export default DeviceCategoryManagementView;