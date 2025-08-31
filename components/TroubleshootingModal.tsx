import React from 'react';
import { TroubleshootingQuery } from '../types';
import { SparklesIcon, XMarkIcon } from './IconComponents';

interface TroubleshootingModalProps {
  query: TroubleshootingQuery;
  aiHelp: string;
  isLoading: boolean;
  onClose: () => void;
}

const TroubleshootingModal: React.FC<TroubleshootingModalProps> = ({ query, aiHelp, isLoading, onClose }) => {
  return (
    <div 
        className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50"
        onClick={onClose}
    >
      <div 
        className="bg-white rounded-lg shadow-2xl max-w-2xl w-full p-8 relative transform transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <XMarkIcon className="w-6 h-6" />
        </button>
        <h2 className="text-2xl font-bold text-brand-black flex items-center mb-4">
          <SparklesIcon className="w-6 h-6 mr-3 text-brand-orange" />
          KI-Fehleranalyse
        </h2>
        <div className="bg-brand-gray-light p-4 rounded-md mb-6">
          <p><strong>Gerät:</strong> {query.device}</p>
          <p><strong>Prüfpunkt:</strong> {query.check}</p>
          {query.notes && <p><strong>Notizen:</strong> {query.notes}</p>}
        </div>
        <div className="max-h-[50vh] overflow-y-auto pr-2">
            {isLoading && (
                <div className="flex flex-col items-center justify-center h-48">
                    <div className="w-8 h-8 border-4 border-dashed rounded-full animate-spin border-brand-orange-dark"></div>
                    <p className="mt-4 text-gray-600">Analysiere Problem...</p>
                </div>
            )}
            {!isLoading && aiHelp && (
                 <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: aiHelp.replace(/\n/g, '<br />').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
            )}
        </div>
      </div>
    </div>
  );
};

export default TroubleshootingModal;