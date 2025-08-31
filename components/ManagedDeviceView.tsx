import React, { useState, useMemo } from 'react';
import { ManagedDevice, Protocol, Manufacturer, DeviceCategory, DeviceType } from '../types';
import { PlusIcon, TrashIcon, DocumentDuplicateIcon, PencilIcon } from './IconComponents';

interface ManagedDeviceViewProps {
    managedDevices: ManagedDevice[];
    setManagedDevices: React.Dispatch<React.SetStateAction<ManagedDevice[]>>;
    protocols: Protocol[];
    manufacturers: Manufacturer[];
    deviceCategories: DeviceCategory[];
    deviceTypes: DeviceType[];
}

const ManagedDeviceView: React.FC<ManagedDeviceViewProps> = ({ 
    managedDevices, 
    setManagedDevices, 
    protocols, 
    manufacturers,
    deviceCategories,
    deviceTypes 
}) => {
    
    const initialFormState = { manufacturerId: '', categoryId: '', typeId: '', protocolId: '' };
    const [newManagedDevice, setNewManagedDevice] = useState<Omit<ManagedDevice, 'id'>>(initialFormState);
    const [editingDevice, setEditingDevice] = useState<ManagedDevice | null>(null);
    
    const inputStyle = "w-full px-3 py-2 border-transparent rounded-md bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange";

    const handleAddManagedDevice = (e: React.FormEvent) => {
        e.preventDefault();
        if (newManagedDevice.manufacturerId && newManagedDevice.categoryId && newManagedDevice.typeId) {
             const exists = managedDevices.some(d => 
                d.manufacturerId === newManagedDevice.manufacturerId &&
                d.categoryId === newManagedDevice.categoryId &&
                d.typeId === newManagedDevice.typeId
            );
            if (exists) {
                alert("Eine Vorlage mit dieser Kombination aus Hersteller, Geräteart und Gerätetyp existiert bereits.");
                return;
            }
            setManagedDevices(prev => [...prev, { ...newManagedDevice, id: crypto.randomUUID() }]);
            setNewManagedDevice(initialFormState);
        }
    };

    const handleUpdateManagedDevice = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingDevice) {
            setManagedDevices(prev => prev.map(d => d.id === editingDevice.id ? editingDevice : d));
            setEditingDevice(null);
        }
    };

    const handleDeleteManagedDevice = (id: string) => {
        if (window.confirm("Möchten Sie diese Vorlage wirklich löschen? Zugehörige Geräte im Gerätepark verlieren ihre Vorlagen-Verknüpfung, bleiben aber bestehen.")) {
            setManagedDevices(prev => prev.filter(d => d.id !== id));
            if (editingDevice?.id === id) {
                setEditingDevice(null);
            }
        }
    };

    const handleEditClick = (device: ManagedDevice) => {
        setEditingDevice(device);
    };

    const handleCancelEdit = () => {
        setEditingDevice(null);
    };


    // Create maps for resolving IDs to names for display
    const manufacturerMap = useMemo(() => manufacturers.reduce((map, m) => ({ ...map, [m.id]: m.name }), {} as Record<string, string>), [manufacturers]);
    const categoryMap = useMemo(() => deviceCategories.reduce((map, c) => ({ ...map, [c.id]: c.name }), {} as Record<string, string>), [deviceCategories]);
    const typeMap = useMemo(() => deviceTypes.reduce((map, t) => ({ ...map, [t.id]: t.name }), {} as Record<string, string>), [deviceTypes]);

    const renderForm = () => {
        if (editingDevice) {
            const manufacturerName = manufacturerMap[editingDevice.manufacturerId] || 'N/A';
            const categoryName = categoryMap[editingDevice.categoryId] || 'N/A';
            const typeName = typeMap[editingDevice.typeId] || 'N/A';

            return (
                 <form onSubmit={handleUpdateManagedDevice} className="bg-white p-6 rounded-lg shadow-md">
                    <h2 className="text-xl font-semibold mb-4 text-brand-black">Vorlage bearbeiten</h2>
                    <div className="space-y-4">
                        <div className="bg-gray-100 p-3 rounded-md border">
                             <p className="text-sm text-gray-500">Hersteller</p>
                             <p className="font-bold text-gray-800">{manufacturerName}</p>
                        </div>
                         <div className="bg-gray-100 p-3 rounded-md border">
                             <p className="text-sm text-gray-500">Geräteart</p>
                             <p className="font-bold text-gray-800">{categoryName}</p>
                        </div>
                         <div className="bg-gray-100 p-3 rounded-md border">
                             <p className="text-sm text-gray-500">Gerätetyp</p>
                             <p className="font-bold text-gray-800">{typeName}</p>
                        </div>
                        <div>
                            <label htmlFor="protocol-edit" className="block text-sm font-medium text-gray-700 mb-1">Prüfprotokoll</label>
                            <select
                                id="protocol-edit"
                                value={editingDevice.protocolId || ''}
                                onChange={e => setEditingDevice({ ...editingDevice, protocolId: e.target.value })}
                                className={inputStyle}
                            >
                                <option value="">Kein spezifisches Protokoll</option>
                                {protocols.map(p => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="flex gap-4 mt-2">
                            <button type="button" onClick={handleCancelEdit} className="w-full bg-gray-200 text-black font-bold py-2 rounded-md hover:bg-gray-300">Abbrechen</button>
                            <button type="submit" className="w-full bg-brand-orange text-white font-bold py-2 rounded-md hover:bg-brand-orange-dark">Änderungen speichern</button>
                        </div>
                    </div>
                </form>
            );
        }

        return (
            <form onSubmit={handleAddManagedDevice} className="bg-white p-6 rounded-lg shadow-md">
                <h2 className="text-xl font-semibold mb-4 text-brand-black">Neue Vorlage anlegen</h2>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Hersteller</label>
                        <select value={newManagedDevice.manufacturerId} onChange={e => setNewManagedDevice({...newManagedDevice, manufacturerId: e.target.value})} className={inputStyle} required>
                            <option value="">Wählen...</option>
                            {manufacturers.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Geräteart</label>
                        <select value={newManagedDevice.categoryId} onChange={e => setNewManagedDevice({...newManagedDevice, categoryId: e.target.value})} className={inputStyle} required>
                            <option value="">Wählen...</option>
                            {deviceCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Gerätetyp</label>
                        <select value={newManagedDevice.typeId} onChange={e => setNewManagedDevice({...newManagedDevice, typeId: e.target.value})} className={inputStyle} required>
                            <option value="">Wählen...</option>
                            {deviceTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="protocol" className="block text-sm font-medium text-gray-700 mb-1">Prüfprotokoll (optional)</label>
                        <select
                            id="protocol"
                            value={newManagedDevice.protocolId || ''}
                            onChange={e => setNewManagedDevice({...newManagedDevice, protocolId: e.target.value})}
                            className={inputStyle}
                        >
                            <option value="">Kein spezifisches Protokoll</option>
                            {protocols.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                    </div>
                    <button type="submit" className="w-full bg-brand-orange text-white py-2 rounded-md hover:bg-brand-orange-dark transition-colors">Vorlage speichern</button>
                </div>
            </form>
        );
    };

    return (
        <div>
            <h1 className="text-3xl font-bold text-brand-black mb-6">Gerätevorlagen verwalten</h1>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    {renderForm()}
                </div>
                <div className="lg:col-span-2">
                    <div className="bg-white p-6 rounded-lg shadow-md">
                            <h2 className="text-xl font-semibold mb-4 text-brand-black">Gespeicherte Vorlagen</h2>
                            <div className="space-y-3 max-h-[70vh] overflow-y-auto">
                            {managedDevices.length > 0 ? managedDevices.map(d => {
                                const linkedProtocol = protocols.find(p => p.id === d.protocolId);
                                const manufacturerName = manufacturerMap[d.manufacturerId] || 'N/A';
                                const categoryName = categoryMap[d.categoryId] || 'N/A';
                                const typeName = typeMap[d.typeId] || 'N/A';
                                const isEditing = editingDevice?.id === d.id;

                                return (
                                    <div key={d.id} className={`p-4 border rounded-md flex justify-between items-center transition-all ${isEditing ? 'bg-orange-100 border-orange-300' : 'bg-gray-50'}`}>
                                        <div>
                                            <p className="font-bold text-gray-800">{manufacturerName} {typeName}</p>
                                            <p className="text-sm text-gray-600">{categoryName}</p>
                                            {linkedProtocol ? 
                                                <p className="text-xs text-orange-800 mt-1 bg-orange-100 px-2 py-0.5 rounded-full inline-block font-semibold">{linkedProtocol.name}</p>
                                                : <p className="text-xs text-gray-500 mt-1">Kein Protokoll zugewiesen</p>
                                            }
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button onClick={() => handleEditClick(d)} className="text-gray-500 hover:text-brand-orange p-1 rounded-md hover:bg-gray-200">
                                                <PencilIcon className="w-5 h-5"/>
                                            </button>
                                            <button onClick={() => handleDeleteManagedDevice(d.id)} className="text-red-500 hover:text-red-700 p-1 rounded-md hover:bg-red-100">
                                                <TrashIcon className="w-5 h-5"/>
                                            </button>
                                        </div>
                                    </div>
                                )
                            }) : (
                                <div className="text-center py-10 text-gray-500">
                                    <DocumentDuplicateIcon className="w-12 h-12 mx-auto text-gray-300 mb-2"/>
                                    <p>Noch keine Vorlagen angelegt.</p>
                                    <p className="text-xs mt-2">Stellen Sie sicher, dass Hersteller, Gerätearten und Gerätetypen in den Stammdaten angelegt sind.</p>
                                </div>
                            )}
                            </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ManagedDeviceView;