

import { ChecklistStatus } from './types';

export const STATUS_OPTIONS: { value: ChecklistStatus; label: string; color: string, iconColor: string }[] = [
  { value: ChecklistStatus.PASSED, label: 'Bestanden', color: 'bg-green-100 text-green-800', iconColor: 'text-green-500' },
  { value: ChecklistStatus.FAILED, label: 'Nicht bestanden', color: 'bg-red-100 text-red-800', iconColor: 'text-red-500' },
  { value: ChecklistStatus.NA, label: 'N/A', color: 'bg-gray-100 text-gray-800', iconColor: 'text-gray-400' },
];

export const STATUS_TO_LETTER: Record<ChecklistStatus, string> = {
  [ChecklistStatus.PASSED]: 'B',
  [ChecklistStatus.FAILED]: 'N',
  [ChecklistStatus.NA]: '-',
  [ChecklistStatus.PENDING]: ''
};