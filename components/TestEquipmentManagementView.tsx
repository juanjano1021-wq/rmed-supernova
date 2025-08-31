import React, { useState, useRef, useMemo, useEffect } from 'react';
import { ArchivedReport, TestEquipment, DeviceType } from '../types';
import { TrashIcon, BeakerIcon, ArrowDownTrayIcon, ArrowUpTrayIcon, ChevronUpDownIcon, XMarkIcon } from './IconComponents';
import { downloadCSV, handleFileUpload } from '../services/csvUtils';

interface TestEquipmentManagementViewProps {
  equipment: TestEquipment[];
  setEquipment: React.Dispatch<React.SetStateAction<TestEquipment[]>>;
  archivedReports: ArchivedReport[];
  deviceTypes: DeviceType[];
}

const MultiSelectTypesDropdown: React.FC<{
    options: DeviceType[];
    selectedIds: string[];
    onChange: (typeId: string) => void;
}> = ({ options, selectedIds, onChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [dropdownRef]);

    const selectedOptions = options.filter(opt => selectedIds.includes(opt.id));

    return (
        <div className="relative" ref={dropdownRef}>
            <label className="block text-sm font-medium text-gray-700 mb-1">Zugeordnete Gerätetypen (optional)</label>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="relative w-full cursor-default rounded-md border border-gray-300 bg-white py-2 pl-3 pr-10 text-left shadow-sm focus:border-brand-orange focus:outline-none focus:ring-1 focus:ring-brand-orange sm:text-sm min-h-[38px]"
            >
                <div className="flex flex-wrap gap-2">
                    {selectedOptions.length === 0 ? (
                        <span className="text-gray-500">Universell für alle Typen</span>
                    ) : (
                        selectedOptions.map(opt => (
                            <span key={opt.id} className="flex items-center gap-1 rounded-full bg-purple-100 px-2 py-1 text-xs font-medium text-purple-800">
                                {opt.name}
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); onChange(opt.id); }}
                                    className="ml-1 flex-shrink-0 rounded-full text-purple-600 hover:bg-purple-200"
                                >
                                    <XMarkIcon className="h-3 w-3" />
                                </button>
                            </span>
                        ))
                    )}
                </div>
                <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2">
                    <ChevronUpDownIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
                </span>
            </button>

            {isOpen && (
                <div className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-md bg-white py-1 text-base shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none sm:text-sm">
                    {options.map((opt) => {
                         const isSelected = selectedIds.includes(opt.id);
                        return (
                           <div key={opt.id} className="relative cursor-default select-none py-2 pl-3 pr-9 text-gray-900 hover:bg-brand-orange/10">
                                <label className="flex items-center space-x-3">
                                    <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={() => onChange(opt.id)}
                                        className="h-4 w-4 rounded border-gray-300 text-brand-orange focus:ring-brand-orange"
                                    />
                                    <span className={`block truncate ${isSelected ? 'font-semibold' : 'font-normal'}`}>{opt.name}</span>
                                </label>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    );
};

export const TestEquipmentManagementView: React.FC<TestEquipmentManagementViewProps> = ({ equipment, setEquipment, archivedReports, deviceTypes }) => {
  const initialFormState = { name: '', serialNumber: '', inventoryNumber: '', deviceTypeIds: [] as string[] };
  const [newEquipment, setNewEquipment] = useState(initialFormState);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  
  const inputStyle = "w-full px-3 py-2 border-transparent rounded-md bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange";

  const handleAddEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (newEquipment.name && newEquipment.serialNumber) {
        const isDuplicate = equipment.some(eq => eq.serialNumber === newEquipment.serialNumber);
        if (isDuplicate) {
            alert("Ein Messmittel mit dieser Seriennummer existiert bereits.");
            return;
        }
      const newEqToAdd: TestEquipment = {
          id: crypto.randomUUID(),
          name: newEquipment.name,
          serialNumber: newEquipment.serialNumber,
          inventoryNumber: newEquipment.inventoryNumber,
          deviceTypeIds: newEquipment.deviceTypeIds.length > 0 ? newEquipment.deviceTypeIds : undefined,
      };
      setEquipment(prev => [...prev, newEqToAdd]);
      setNewEquipment(initialFormState);
    }
  };
  
  const usedEquipmentNames = useMemo(() => {
    const names = new Set<string>();
    archivedReports.forEach(report => {
        report.deviceInfo.testEquipment?.forEach(eqName => {
            names.add(eqName);
        });
    });
    return names;
  }, [archivedReports]);

  const usedEquipmentIds = useMemo(() => {
    const ids = new Set<string>();
    const getEquipmentString = (eq: TestEquipment) => `${eq.name} (IN: ${eq.inventoryNumber || '-'})`;
    
    equipment.forEach(eq => {
        if (usedEquipmentNames.has(getEquipmentString(eq))) {
            ids.add(eq.id);
        }
    });
    return ids;
  }, [equipment, usedEquipmentNames]);


  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;

    const usedSelected = selectedIds.some(id => usedEquipmentIds.has(id));

    if (usedSelected) {
        alert("Einige der ausgewählten Messmittel werden in archivierten Protokollen verwendet und können nicht gelöscht werden. Bitte heben Sie die Auswahl für diese Einträge auf.");
        return;
    }
    
    setIsDeleteConfirmOpen(true);
  };

  const handleConfirmDeletion = () => {
    setEquipment(prev => prev.filter(e => !selectedIds.includes(e.id)));
    setSelectedIds([]);
    setIsDeleteConfirmOpen(false);
  };


  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
        setSelectedIds(equipment.map(e => e.id));
    } else {
        setSelectedIds([]);
    }
  };

  const handleSelectOne = (id: string) => {
      setSelectedIds(prev => 
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
  };

  const deviceTypeMap = useMemo(() => deviceTypes.reduce((map, dt) => ({ ...map, [dt.id]: dt.name }), {} as Record<string, string>), [deviceTypes]);

  const handleExport = () => {
    const exportData = equipment.map(e => ({
      'Name des Messmittels': e.name,
      'Seriennummer': e.serialNumber,
      'Inventarnummer': e.inventoryNumber,
      'Zugeordnete Gerätetypen': e.deviceTypeIds?.map(id => deviceTypeMap[id]).join(', ') || ''
    }));
    downloadCSV(exportData, 'messmittel_export');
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

                  const typeNameToIdMap = deviceTypes.reduce((map, dt) => ({ ...map, [dt.name.toLowerCase()]: dt.id }), {} as Record<string, string>);

                  const mappedData = data.map((item: any) => {
                      const typeNames = (item['Zugeordnete Gerätetypen'] || item['deviceTypeNames'] || '').split(',').map((s: string) => s.trim()).filter(Boolean);
                      const deviceTypeIds = typeNames.map((name: string) => typeNameToIdMap[name.toLowerCase()]).filter(Boolean);
                      
                      return {
                        name: String(item['Name des Messmittels'] || item['name'] || ''),
                        serialNumber: String(item['Seriennummer'] || item['serialNumber'] || ''),
                        inventoryNumber: String(item['Inventarnummer'] || item['inventoryNumber'] || ''),
                        deviceTypeIds: deviceTypeIds.length > 0 ? deviceTypeIds : undefined,
                      }
                  }).filter(item => 
                      item.name.trim() !== '' && 
                      item.serialNumber.trim() !== ''
                  );
                  
                  if (mappedData.length === 0) {
                      alert("Keine gültigen Messmittel in der Datei gefunden.");
                      return;
                  }
                  
                  let addedCount = 0;
                  let duplicateCount = 0;

                  setEquipment(prev => {
                      const existingSerialNumbers = new Set(prev.map(eq => eq.serialNumber.toLowerCase()));
                      const newEquipmentList = [...prev];
                      
                      for (const item of mappedData) {
                          const lowerSerial = item.serialNumber.toLowerCase();
                          if (!existingSerialNumbers.has(lowerSerial)) {
                              newEquipmentList.push({ ...item, id: crypto.randomUUID() });
                              existingSerialNumbers.add(lowerSerial);
                              addedCount++;
                          } else {
                              duplicateCount++;
                          }
                      }
                      return newEquipmentList;
                  });

                   alert(`Import abgeschlossen: ${addedCount} neue${addedCount === 1 ? 's' : ''} Messmittel hinzugefügt. ${duplicateCount} Duplikat${duplicateCount === 1 ? '' : 'e'} wurde${duplicateCount === 1 ? 'n' : ''} ignoriert.`);

              },
              (error) => alert(`Importfehler: ${error}`)
          );
      }
      if(event.target) {
          event.target.value = '';
      }
  };
  
  const handleTypeAssignmentChange = (typeId: string) => {
    setNewEquipment(prev => {
        const currentIds = prev.deviceTypeIds || [];
        const newIds = currentIds.includes(typeId)
            ? currentIds.filter(id => id !== typeId)
            : [...currentIds, typeId];
        return { ...prev, deviceTypeIds: newIds };
    });
};

  return (
    <div>
      <div className="flex justify-between items-center mb-6 gap-4 flex-wrap">
        <h1 className="text-3xl font-bold text-brand-black">Messmittel verwalten</h1>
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
          <form onSubmit={handleAddEquipment} className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4 text-brand-black">Neues Messmittel anlegen</h2>
            <div className="space-y-4">
              <input value={newEquipment.name} onChange={e => setNewEquipment({ ...newEquipment, name: e.target.value })} placeholder="Name des Messmittels" className={inputStyle} required />
              <input value={newEquipment.serialNumber} onChange={e => setNewEquipment({ ...newEquipment, serialNumber: e.target.value })} placeholder="Seriennummer" className={inputStyle} required />
              <input value={newEquipment.inventoryNumber} onChange={e => setNewEquipment({ ...newEquipment, inventoryNumber: e.target.value })} placeholder="Inventarnummer (optional)" className={inputStyle} />
              <MultiSelectTypesDropdown 
                options={deviceTypes}
                selectedIds={newEquipment.deviceTypeIds}
                onChange={handleTypeAssignmentChange}
              />
              <button type="submit" className="w-full bg-brand-orange text-white py-2 rounded-md hover:bg-brand-orange-dark transition-colors">Messmittel speichern</button>
            </div>
          </form>
        </div>
        <div className="lg:col-span-2">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold text-brand-black">Bestehende Messmittel</h2>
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
              {equipment.length > 0 && (
                    <div className="border-b pb-2 mb-2 flex items-center gap-4 px-4">
                        <input
                            type="checkbox"
                            id="select-all-equipment"
                            onChange={handleSelectAll}
                            checked={equipment.length > 0 && selectedIds.length === equipment.length}
                            className="h-5 w-5 rounded border-gray-300 text-brand-orange focus:ring-brand-orange"
                        />
                        <label htmlFor="select-all-equipment" className="font-semibold text-gray-600 cursor-pointer">Alle auswählen</label>
                    </div>
                )}
              {equipment.length > 0 ? equipment.map(e => {
                const isUsed = usedEquipmentIds.has(e.id);
                const isSelected = selectedIds.includes(e.id);
                return (
                 <div key={e.id} className={`border rounded-md p-4 flex flex-col justify-between items-start transition-colors ${isSelected ? 'bg-orange-100 border-brand-orange' : 'bg-gray-50'}`}>
                    <div className="flex items-start gap-4 w-full" onClick={() => handleSelectOne(e.id)}>
                        <input
                            type="checkbox"
                            id={`equipment-${e.id}`}
                            checked={isSelected}
                            onChange={() => handleSelectOne(e.id)}
                            onClick={(e) => e.stopPropagation()}
                            className="h-5 w-5 rounded border-gray-300 text-brand-orange focus:ring-brand-orange mt-1 flex-shrink-0"
                        />
                        <div className="flex-grow">
                            <p className="font-bold text-brand-black">{e.name}</p>
                            <p className="text-sm text-gray-600">SN: {e.serialNumber}</p>
                            {e.inventoryNumber && <p className="text-sm text-gray-500 mt-1">IN: {e.inventoryNumber}</p>}
                        </div>
                         {isUsed && (
                            <span title="Dieses Messmittel wird in Protokollen verwendet." className="text-xs font-bold text-orange-800 bg-orange-200 px-2 py-1 rounded-full flex-shrink-0 self-center">In Verwendung</span>
                        )}
                    </div>
                    {e.deviceTypeIds && e.deviceTypeIds.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1 pl-9">
                            {e.deviceTypeIds.map(id => (
                                <span key={id} className="text-xs bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full font-semibold">{deviceTypeMap[id] || 'Unbekannt'}</span>
                            ))}
                        </div>
                    )}
                </div>
              )}) : (
                <div className="text-center py-10 text-gray-500">
                    <BeakerIcon className="w-12 h-12 mx-auto text-gray-300 mb-2"/>
                    <p>Noch keine Messmittel angelegt.</p>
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
            <p className="text-gray-600 mb-6">
                Möchten Sie die {selectedIds.length} ausgewählte(n) Messmittel wirklich endgültig löschen?
            </p>
            <div className="flex justify-end gap-4">
              <button
                type="button"
                onClick={() => setIsDeleteConfirmOpen(false)}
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
