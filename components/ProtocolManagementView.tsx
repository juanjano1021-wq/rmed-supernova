import React, { useState, useMemo } from 'react';
import { Protocol, ChecklistItemData } from '../types';
import { PlusIcon, TrashIcon, DocumentTextIcon } from './IconComponents';

interface ProtocolManagementViewProps {
  protocols: Protocol[];
  onAddProtocol: (name: string) => void;
  onUpdateProtocol: (protocol: Protocol) => void;
  onDeleteProtocol: (id: string) => void;
}

const ProtocolManagementView: React.FC<ProtocolManagementViewProps> = ({
  protocols,
  onAddProtocol,
  onUpdateProtocol,
  onDeleteProtocol
}) => {
  const [newProtocolName, setNewProtocolName] = useState('');
  const [selectedProtocolId, setSelectedProtocolId] = useState<string | null>(null);
  
  const initialStepState: Omit<ChecklistItemData, 'id'> = { 
      text: '', 
      hasMeasurement: false, 
      lowerLimit: undefined, 
      upperLimit: undefined,
      unit: '',
  };
  const [newStep, setNewStep] = useState(initialStepState);

  const selectedProtocol = useMemo(() =>
    protocols.find(p => p.id === selectedProtocolId),
    [protocols, selectedProtocolId]
  );

  const handleAddProtocol = (e: React.FormEvent) => {
    e.preventDefault();
    if (newProtocolName.trim()) {
      onAddProtocol(newProtocolName.trim());
      setNewProtocolName('');
    }
  };

  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedProtocol && newStep.text) {
      const stepToAdd: ChecklistItemData = {
        id: crypto.randomUUID(),
        text: newStep.text,
        hasMeasurement: newStep.hasMeasurement,
        lowerLimit: newStep.hasMeasurement ? Number(newStep.lowerLimit) || undefined : undefined,
        upperLimit: newStep.hasMeasurement ? Number(newStep.upperLimit) || undefined : undefined,
        unit: newStep.hasMeasurement ? newStep.unit : undefined,
      };
      
      const updatedProtocol = {
        ...selectedProtocol,
        steps: [...selectedProtocol.steps, stepToAdd]
      };
      onUpdateProtocol(updatedProtocol);
      setNewStep(initialStepState);
    }
  };
  
  const handleDeleteStep = (stepId: string) => {
      if (selectedProtocol) {
          const updatedProtocol = {
              ...selectedProtocol,
              steps: selectedProtocol.steps.filter(s => s.id !== stepId)
          };
          onUpdateProtocol(updatedProtocol);
      }
  };

  const handleDeleteProtocolClick = (protocolId: string) => {
    if (window.confirm("Möchten Sie dieses Protokoll wirklich löschen? Es wird auch von allen verknüpften Geräten entfernt.")) {
        onDeleteProtocol(protocolId);
        if (selectedProtocolId === protocolId) {
            setSelectedProtocolId(null);
        }
    }
  }
  
  const inputStyle = "w-full px-3 py-2 border-transparent rounded-md bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange";

  return (
    <div>
      <h1 className="text-3xl font-bold text-brand-black mb-6">Prüfprotokolle verwalten</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Column 1: Protocol List */}
        <div className="md:col-span-1">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4 text-brand-black">Protokolle</h2>
            <form onSubmit={handleAddProtocol} className="flex gap-2 mb-4">
              <input
                value={newProtocolName}
                onChange={e => setNewProtocolName(e.target.value)}
                placeholder="Neues Protokoll..."
                className={inputStyle}
              />
              <button type="submit" className="bg-brand-orange text-white p-2 rounded-md hover:bg-brand-orange-dark transition-colors flex-shrink-0">
                <PlusIcon className="w-5 h-5"/>
              </button>
            </form>
            <ul className="space-y-2 max-h-[60vh] overflow-y-auto">
              {protocols.map(p => (
                <li
                  key={p.id}
                  onClick={() => setSelectedProtocolId(p.id)}
                  className={`p-3 rounded-md cursor-pointer transition-colors flex justify-between items-center ${
                    selectedProtocolId === p.id ? 'bg-orange-100 border-l-4 border-brand-orange' : 'hover:bg-gray-100'
                  }`}
                >
                  <span className="font-medium text-gray-800">{p.name}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteProtocolClick(p.id); }}
                    className="text-red-400 hover:text-red-600 p-1"
                  >
                     <TrashIcon className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Column 2: Protocol Editor */}
        <div className="md:col-span-2">
          <div className="bg-white p-6 rounded-lg shadow-md min-h-[75vh]">
            {selectedProtocol ? (
              <div>
                <h2 className="text-2xl font-bold text-brand-black mb-4">{selectedProtocol.name}</h2>
                <div className="mb-6">
                  <h3 className="text-lg font-semibold mb-3">Neuen Prüfschritt hinzufügen</h3>
                  <form onSubmit={handleAddStep} className="p-4 bg-gray-50 rounded-lg space-y-3 border">
                     <input value={newStep.text} onChange={e => setNewStep({...newStep, text: e.target.value})} placeholder="Text des Prüfschritts" className={inputStyle} required />
                     <div className="flex items-center">
                        <input
                            id="hasMeasurement"
                            type="checkbox"
                            checked={newStep.hasMeasurement}
                            onChange={e => setNewStep({ ...newStep, hasMeasurement: e.target.checked })}
                            className="h-4 w-4 rounded border-gray-300 text-brand-orange focus:ring-brand-orange"
                        />
                        <label htmlFor="hasMeasurement" className="ml-2 block text-sm text-gray-900">
                            Erfordert Messwert
                        </label>
                    </div>
                     {newStep.hasMeasurement && (
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
                           <input type="number" value={newStep.lowerLimit ?? ''} onChange={e => setNewStep({...newStep, lowerLimit: e.target.valueAsNumber})} placeholder="Unterer Grenzwert" className={inputStyle} />
                           <input type="number" value={newStep.upperLimit ?? ''} onChange={e => setNewStep({...newStep, upperLimit: e.target.valueAsNumber})} placeholder="Oberer Grenzwert" className={inputStyle} />
                           <input value={newStep.unit ?? ''} onChange={e => setNewStep({...newStep, unit: e.target.value})} placeholder="Einheit (z.B. µA, Ω)" className={inputStyle} />
                        </div>
                     )}
                     <button type="submit" className="w-full bg-green-600 text-white py-2 rounded-md hover:bg-green-700 transition-colors">Schritt hinzufügen</button>
                  </form>
                </div>
                <div>
                   <h3 className="text-lg font-semibold mb-3">Bestehende Prüfschritte ({selectedProtocol.steps.length})</h3>
                   <div className="space-y-3 max-h-[40vh] overflow-y-auto pr-2">
                       {selectedProtocol.steps.length > 0 ? selectedProtocol.steps.map(step => (
                           <div key={step.id} className="p-3 border rounded-md bg-gray-50 flex justify-between items-start">
                               <div>
                                   <p className="font-semibold text-gray-700">{step.text}</p>
                                   {step.hasMeasurement && <p className="text-xs text-blue-600 mt-1 font-semibold">Grenzwerte: {step.lowerLimit ?? 'N/A'} bis {step.upperLimit ?? 'N/A'} {step.unit || ''}</p>}
                               </div>
                               <button onClick={() => handleDeleteStep(step.id)} className="text-red-500 hover:text-red-700 p-1 flex-shrink-0">
                                   <TrashIcon className="w-5 h-5"/>
                               </button>
                           </div>
                       )) : <p className="text-gray-500 italic text-center py-4">Noch keine Prüfschritte für dieses Protokoll angelegt.</p>}
                   </div>
                </div>
              </div>
            ) : (
                <div className="flex flex-col items-center justify-center h-full text-center text-gray-500">
                    <DocumentTextIcon className="w-16 h-16 mb-4 text-gray-300"/>
                    <h3 className="text-xl font-semibold">Kein Protokoll ausgewählt</h3>
                    <p className="max-w-xs mt-1">Wählen Sie ein Protokoll aus der Liste aus oder erstellen Sie ein neues, um Prüfschritte hinzuzufügen.</p>
                </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProtocolManagementView;