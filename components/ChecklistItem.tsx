import React, { useMemo } from 'react';
import { ChecklistItemData, ChecklistResult, ChecklistStatus } from '../types';
import { SparklesIcon } from './IconComponents';

interface ChecklistItemProps {
  item: ChecklistItemData;
  result: ChecklistResult;
  onUpdate: (result: ChecklistResult) => void;
  onOpenTroubleshoot: (check: string, notes: string) => void;
}

const statusStyles: Record<ChecklistStatus, { base: string, active: string }> = {
  [ChecklistStatus.PASSED]: {
    base: 'text-green-700',
    active: 'border-2 border-brand-orange bg-white text-brand-orange font-semibold',
  },
  [ChecklistStatus.FAILED]: {
    base: 'text-red-700',
    active: 'border-2 border-red-500 bg-white text-red-500 font-semibold',
  },
  [ChecklistStatus.NA]: {
    base: 'text-gray-700',
    active: 'border-2 border-gray-500 bg-white text-gray-600 font-semibold',
  },
  [ChecklistStatus.PENDING]: {
    base: '',
    active: '',
  },
};

const ChecklistItem: React.FC<ChecklistItemProps> = ({ item, result, onUpdate, onOpenTroubleshoot }) => {
  const handleStatusChange = (status: ChecklistStatus) => {
    onUpdate({ ...result, status });
  };

  const handleNotesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onUpdate({ ...result, notes: e.target.value });
  };

  const handleMeasurementChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdate({ ...result, measurement: e.target.value });
  };

  const measurementState = useMemo(() => {
    if (!item.hasMeasurement || !result.measurement) {
        return 'default';
    }
    const value = parseFloat(result.measurement.replace(',', '.'));
    if (isNaN(value)) return 'default';

    const lower = item.lowerLimit;
    const upper = item.upperLimit;
    if (lower !== undefined && upper !== undefined) {
        return value >= lower && value <= upper ? 'valid' : 'invalid';
    }
    if (lower !== undefined) {
        return value >= lower ? 'valid' : 'invalid';
    }
    if (upper !== undefined) {
        return value <= upper ? 'valid' : 'invalid';
    }

    return 'default';
  }, [result.measurement, item.lowerLimit, item.upperLimit, item.hasMeasurement]);
  
  const measurementInputClasses = () => {
    let base = "w-full mt-1 px-3 py-2 rounded-md text-sm bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange transition-all border-4";
    switch(measurementState) {
        case 'valid': return `${base} border-green-500`;
        case 'invalid': return `${base} border-red-500`;
        default: return `${base} border-transparent`;
    }
  }

  const getStatusButtonClass = (status: ChecklistStatus) => {
      const inactiveClass = 'bg-gray-200 text-gray-700 hover:bg-gray-300';
      const activeClass = statusStyles[status]?.active || '';
      return result.status === status ? activeClass : inactiveClass;
  }

  return (
    <div className="border border-brand-gray-DEFAULT rounded-lg p-4 transition-all hover:shadow-md bg-white">
      <div className="flex justify-between items-start gap-4">
        <div className="flex-grow">
          <h4 className="font-semibold text-gray-800">{item.text}</h4>
        </div>
        <div className="flex items-center space-x-2 flex-shrink-0">
             <button onClick={() => handleStatusChange(ChecklistStatus.PASSED)} className={`px-4 py-1 text-sm rounded-full transition-all ${getStatusButtonClass(ChecklistStatus.PASSED)}`}>Bestanden</button>
             <button onClick={() => handleStatusChange(ChecklistStatus.FAILED)} className={`px-4 py-1 text-sm rounded-full transition-all ${getStatusButtonClass(ChecklistStatus.FAILED)}`}>Nicht bestanden</button>
             <button onClick={() => handleStatusChange(ChecklistStatus.NA)} className={`px-4 py-1 text-sm rounded-full transition-all ${getStatusButtonClass(ChecklistStatus.NA)}`}>N/A</button>
        </div>
      </div>
      
      {result.status !== ChecklistStatus.PENDING && (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-gray-600">Notizen</label>
            <textarea
              value={result.notes}
              onChange={handleNotesChange}
              placeholder="Notizen hinzufügen..."
              className="w-full mt-1 px-3 py-2 border border-transparent rounded-md text-sm bg-brand-black text-white font-bold placeholder-gray-400 focus:ring-2 focus:ring-offset-2 focus:ring-offset-brand-black focus:ring-brand-orange transition"
              rows={2}
            ></textarea>
          </div>
          {item.hasMeasurement && (
            <div>
              <label className="text-xs font-semibold text-gray-600 flex justify-between">
                <span>Messwert</span>
                <span className="font-normal text-gray-500">
                    Grenzwerte: {item.lowerLimit ?? 'N/A'} bis {item.upperLimit ?? 'N/A'} {item.unit}
                </span>
              </label>
              <div className="relative">
                 <input
                    type="text"
                    value={result.measurement || ''}
                    onChange={handleMeasurementChange}
                    placeholder="z.B. 0,116"
                    className={measurementInputClasses()}
                  />
                  {item.unit && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 font-bold">{item.unit}</span>}
              </div>
            </div>
          )}
        </div>
      )}

      {result.status === ChecklistStatus.FAILED && (
        <div className="mt-3 flex justify-end">
          <button
            onClick={() => onOpenTroubleshoot(item.text, result.notes)}
            className="flex items-center space-x-2 bg-orange-100 text-brand-orange-dark font-semibold py-2 px-4 rounded-md hover:bg-orange-200 transition-colors text-sm"
          >
            <SparklesIcon className="w-4 h-4" />
            <span>Hilfe bei der Fehlerbehebung</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default ChecklistItem;