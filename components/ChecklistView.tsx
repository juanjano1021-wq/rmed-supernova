import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChecklistItemData, ChecklistResult, DeviceInfo, TestEquipment } from '../types';
import ChecklistItem from './ChecklistItem';
import { ReinholdLogo, ChevronUpDownIcon, XMarkIcon } from './IconComponents';

interface ChecklistViewProps {
  checklistItems: ChecklistItemData[];
  results: Record<string, ChecklistResult>;
  onUpdateResult: (id: string, result: ChecklistResult) => void;
  onOpenTroubleshoot: (check: string, notes: string) => void;
  onComplete: () => void;
  isComplete: boolean;
  deviceInfo: DeviceInfo;
  setDeviceInfo: React.Dispatch<React.SetStateAction<DeviceInfo | null>>;
  allTestEquipment: TestEquipment[];
}

const InfoInput: React.FC<{ label: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; type?: string; }> = ({ label, value, onChange, type = "text" }) => (
    <div>
        <label className="block text-xs font-medium text-gray-500">{label}</label>
        <input 
            type={type}
            value={value}
            onChange={onChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-brand-orange focus:ring-brand-orange sm:text-sm bg-gray-50 p-2 text-black"
        />
    </div>
);

const MultiSelectDropdown: React.FC<{
    equipment: TestEquipment[];
    selected: string[];
    onChange: (equipmentString: string) => void;
}> = ({ equipment, selected, onChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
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

    const filteredEquipment = useMemo(() =>
        equipment.filter(eq =>
            eq.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            eq.inventoryNumber.toLowerCase().includes(searchTerm.toLowerCase())
        ), [equipment, searchTerm]
    );
    
    const getEquipmentString = (eq: TestEquipment) => `${eq.name} (IN: ${eq.inventoryNumber || '-'})`;

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="relative w-full cursor-default rounded-md border border-gray-300 bg-white py-2 pl-3 pr-10 text-left shadow-sm focus:border-brand-orange focus:outline-none focus:ring-1 focus:ring-brand-orange sm:text-sm"
            >
                <div className="flex flex-wrap gap-2">
                    {selected.length === 0 ? (
                        <span className="text-gray-500">Messmittel auswählen...</span>
                    ) : (
                        selected.map(sel => (
                            <span key={sel} className="flex items-center gap-1 rounded-full bg-brand-orange/20 px-2 py-1 text-xs font-medium text-brand-orange-dark">
                                {sel}
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onChange(sel);
                                    }}
                                    className="ml-1 flex-shrink-0 rounded-full text-brand-orange-dark hover:bg-brand-orange/40"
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
                    <div className="p-2">
                        <input
                            type="text"
                            placeholder="Suchen..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full rounded-md border-gray-300 px-2 py-1"
                        />
                    </div>
                    {filteredEquipment.map((eq) => {
                         const equipmentString = getEquipmentString(eq);
                         const isSelected = selected.includes(equipmentString);
                        return (
                           <div key={eq.id}
                                className={`relative cursor-default select-none py-2 pl-3 pr-9 text-gray-900 hover:bg-brand-orange/10`}
                            >
                                <label className="flex items-center space-x-3">
                                    <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={() => onChange(equipmentString)}
                                        className="h-4 w-4 rounded border-gray-300 text-brand-orange focus:ring-brand-orange"
                                    />
                                    <span className={`block truncate ${isSelected ? 'font-semibold' : 'font-normal'}`}>
                                       {eq.name} <span className="text-gray-500 text-xs">(IN: {eq.inventoryNumber || '-'})</span>
                                    </span>
                                </label>
                            </div>
                        )
                    })}
                </div>
            )}
        </div>
    );
};


const ChecklistView: React.FC<ChecklistViewProps> = ({
  checklistItems,
  results,
  onUpdateResult,
  onOpenTroubleshoot,
  onComplete,
  isComplete,
  deviceInfo,
  setDeviceInfo,
  allTestEquipment
}) => {

  const handleInfoChange = (field: keyof DeviceInfo, value: string) => {
    setDeviceInfo(prev => prev ? { ...prev, [field]: value } : null);
  };
  
  const handleTestEquipmentChange = (equipmentString: string) => {
      setDeviceInfo(prev => {
          if (!prev) return null;
          const currentEquipment = prev.testEquipment || [];
          const newEquipment = currentEquipment.includes(equipmentString)
            ? currentEquipment.filter(e => e !== equipmentString)
            : [...currentEquipment, equipmentString];
          return { ...prev, testEquipment: newEquipment };
      });
  };

  const filteredTestEquipment = useMemo(() => {
    if (!deviceInfo?.typeId) {
        return allTestEquipment.filter(eq => !eq.deviceTypeIds || eq.deviceTypeIds.length === 0);
    }
    return allTestEquipment.filter(eq => 
        !eq.deviceTypeIds || 
        eq.deviceTypeIds.length === 0 || 
        eq.deviceTypeIds.includes(deviceInfo.typeId)
    );
}, [allTestEquipment, deviceInfo?.typeId]);

  if (checklistItems.length === 0) {
    return (
        <div className="bg-white p-8 rounded-lg shadow-lg text-center">
            <ReinholdLogo className="mx-auto mb-4" />
            <h2 className="text-2xl font-semibold text-brand-black">Kein Prüfprotokoll gefunden</h2>
            <p className="mt-2 text-gray-600">Für das ausgewählte Gerät ist kein Prüfprotokoll hinterlegt oder das Protokoll enthält keine Prüfschritte.</p>
            <p className="mt-1 text-gray-600">Bitte weisen Sie in der Gerätevorlagen-Verwaltung ein Protokoll zu.</p>
        </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="bg-white p-6 rounded-lg shadow-lg">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Prüfung für: <span className="text-brand-orange">{deviceInfo.manufacturer} {deviceInfo.model}</span></h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-6 text-gray-800">
            <div><span className="font-semibold text-gray-500 block">Seriennr.</span> {deviceInfo.serialNumber}</div>
            <div><span className="font-semibold text-gray-500 block">Inventarnr.</span> {deviceInfo.inventoryNumber}</div>
            <div><span className="font-semibold text-gray-500 block">Protokoll</span> {deviceInfo.protocolName}</div>
            <div></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 border-t pt-4">
             <InfoInput label="Prüfer" value={deviceInfo.inspector || ''} onChange={e => handleInfoChange('inspector', e.target.value)} />
             <InfoInput label="Prüfdatum" value={deviceInfo.testDate || ''} onChange={e => handleInfoChange('testDate', e.target.value)} type="date" />
             <InfoInput label="Nächste Prüfung" value={deviceInfo.nextTestDate || ''} onChange={e => handleInfoChange('nextTestDate', e.target.value)} type="date" />
             <InfoInput label="Standort" value={deviceInfo.location || ''} onChange={e => handleInfoChange('location', e.target.value)} />
             <InfoInput label="Raum" value={deviceInfo.room || ''} onChange={e => handleInfoChange('room', e.target.value)} />
             <InfoInput label="Softwarestand" value={deviceInfo.softwareVersion || ''} onChange={e => handleInfoChange('softwareVersion', e.target.value)} />
             <div className="md:col-span-2 lg:col-span-3">
                 <label className="block text-xs font-medium text-gray-500">Bemerkungen</label>
                 <textarea
                    value={deviceInfo.remarks || ''}
                    onChange={e => handleInfoChange('remarks', e.target.value)}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-brand-orange focus:ring-brand-orange sm:text-sm bg-gray-50 p-2 text-black"
                    rows={2}
                 />
             </div>
          </div>
      </div>
      
       <div className="bg-white p-6 rounded-lg shadow-lg">
        <h2 className="text-xl font-bold text-gray-800 mb-4 border-b-2 border-brand-gray-DEFAULT pb-2">
          Verwendete Messmittel
        </h2>
        {allTestEquipment.length > 0 ? (
           <MultiSelectDropdown
                equipment={filteredTestEquipment}
                selected={deviceInfo.testEquipment || []}
                onChange={handleTestEquipmentChange}
           />
        ) : (
            <p className="text-sm text-gray-500">Keine Messmittel in den Stammdaten hinterlegt.</p>
        )}
      </div>

      <div className="bg-white p-6 rounded-lg shadow-lg">
        <h2 className="text-xl font-bold text-gray-800 mb-4 border-b-2 border-brand-gray-DEFAULT pb-2">
          Prüfschritte
        </h2>
        <div className="space-y-4">
          {checklistItems.map(item => (
            <ChecklistItem
              key={item.id}
              item={item}
              result={results[item.id]}
              onUpdate={(result) => onUpdateResult(item.id, result)}
              onOpenTroubleshoot={onOpenTroubleshoot}
            />
          ))}
        </div>
      </div>
      
      <div className="mt-8 flex justify-end">
        <button
          onClick={onComplete}
          disabled={!isComplete}
          className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-8 rounded-md transition-colors duration-300 shadow-md disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          Prüfung abschließen & Bericht als PDF erstellen
        </button>
      </div>
    </div>
  );
};

export default ChecklistView;