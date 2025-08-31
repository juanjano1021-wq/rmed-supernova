export type AppView = 
    'dashboard' | 
    'customers' | 
    'deviceInstances' | 
    'protocols' | 
    'settings' | 
    'inspection' | 
    'userManagement' | 
    'testEquipment' | 
    'customerDocuments' |
    'manufacturers' |
    'deviceCategories' |
    'deviceTypes' |
    'managedDevices';

export enum View {
  CHECKLIST = 'checklist',
  SUMMARY = 'summary',
}

export enum ChecklistStatus {
  PENDING = 'PENDING',
  PASSED = 'PASSED',
  FAILED = 'FAILED',
  NA = 'NA',
}

export interface User {
  id: string;
  name: string;
  password: string; // In einer echten Anwendung sollte dies ein Hash sein.
}

export interface CompanyInfo {
  name: string;
  address: string;
  phone: string;
  email: string;
  fax: string;
}

export interface Customer {
  id: string;
  name: string;
  street: string;
  houseNumber: string;
  zip: string;
  city: string;
  phone: string;
  contactPerson: string;
}

export interface Protocol {
  id:string;
  name: string;
  steps: ChecklistItemData[];
}

export interface TestEquipment {
    id: string;
    name: string;
    serialNumber: string;
    inventoryNumber: string;
    deviceTypeIds?: string[];
}

export interface Manufacturer {
    id: string;
    name: string;
}

export interface DeviceCategory {
    id: string;
    name: string;
}

export interface DeviceType {
    id: string;
    name: string;
}

// This is the "Gerätevorlage"
export interface ManagedDevice {
  id: string;
  manufacturerId: string;
  categoryId: string;
  typeId: string;
  protocolId?: string;
}


export type DeviceInstanceStatus = 'READY_FOR_TEST' | 'NOT_TESTABLE';
export type NotTestableReason = 'NOT_FOUND' | 'OUT_OF_ORDER' | 'OTHER';


// This is a concrete device in the "Gerätepark"
export interface DeviceInstance {
    id: string;
    customerId: string;
    managedDeviceId: string;
    serialNumber: string;
    inventoryNumber: string;
    location?: string;
    room?: string;
    testType?: 'STK' | 'MTK' | 'DGUV V3' | 'Inspektion';
    testInterval?: '6 Monate' | '1 Jahr' | '2 Jahre' | '3 Jahre';
    orderNumber?: string;
    status?: DeviceInstanceStatus;
    notTestableReason?: NotTestableReason;
    statusNotes?: string;
}


// This holds all information for a running inspection
export interface DeviceInfo {
  // From ManagedDevice (resolved names)
  category: string;
  manufacturer: string;
  model: string;
  typeId?: string;
  protocolId?: string;
  protocolName?: string;
  reportNumber?: number;
  
  // From DeviceInstance
  serialNumber: string;
  inventoryNumber: string;
  
  // From Customer
  customerId: string;
  
  // From User input during inspection
  location: string;
  room: string;
  inspector?: string;
  softwareVersion?: string;
  remarks?: string;
  testDate?: string;
  nextTestDate?: string;
  testEquipment?: string[];
}

export interface ChecklistItemData {
  id: string;
  text: string;
  hasMeasurement: boolean;
  lowerLimit?: number;
  upperLimit?: number;
  unit?: string;
}

export interface ChecklistResult {
  status: ChecklistStatus;
  notes: string;
  measurement?: string;
}

export interface TroubleshootingQuery {
    device: string;
    check: string;
    notes: string;
}

export interface ArchivedReport {
    id: string;
    deviceInfo: DeviceInfo;
    results: Record<string, ChecklistResult>;
    checklistItems: ChecklistItemData[];
    timestamp: string;
}