export type AppModule = 'kosan' | 'laundry';
export type PaymentMethod = 'QRIS' | 'Transfer' | 'Tunai';
export type PaymentStatus = 'Belum Bayar' | 'Lunas';
export type InventoryCondition = 'Baik' | 'Perlu Dicek';
export type BuildingName = 'GS 05' | 'GS 06';

export interface PaymentConfig {
  module: AppModule;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  qrisImage: string | null;
}

export interface Period {
  key: string;
  label: string;
  short: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface RoomType {
  id: string;
  name: string;
  price: number;
  desc: string;
  defaultItems: string[];
}

export interface Resident {
  name: string;
  phone: string;
  job: string;
  checkIn: string;
}

export interface ResidentContact {
  id: string;
  name: string;
  relation: string;
  phone: string;
}

export interface RoomInventoryItem {
  id: string;
  name: string;
  qty: number;
  condition: InventoryCondition;
}

export interface Room {
  id: string;
  building: BuildingName;
  floor: number;
  typeId: string;
  occupied: boolean;
  dueDay: number;
  resident: Resident | null;
  contacts: ResidentContact[];
  inventory: RoomInventoryItem[];
  skSigned: boolean;
  skSignedAt: string | null;
  skSignatureData: string | null;
}

export interface RentTransaction {
  id: string;
  monthKey: string;
  roomId: string;
  residentName: string;
  amount: number;
  status: PaymentStatus;
  method: PaymentMethod | null;
  date: string | null;
  proof: string | null;
}

export interface AgreementClause {
  id: number;
  sortOrder: number;
  clauseText: string;
}

export type LaundryCategory = 'kiloan' | 'satuan';

export interface LaundryServiceVar {
  id: string;
  category: LaundryCategory;
  name: string;
  price: number;
  unit: string;
}

export interface LaundrySatuanItem {
  id: string;
  name: string;
  price: number;
  unit: string;
}

export interface LaundryOrderItem {
  id: string;
  type: LaundryCategory;
  desc: string;
  qty: number;
  unit: string;
  subtotal: number;
}

export interface LaundryOrder {
  id: string;
  roomId: string;
  residentName: string;
  items: LaundryOrderItem[];
  total: number;
  status: PaymentStatus;
  payMethod: PaymentMethod | null;
  paidDate: string | null;
  proof: string | null;
  month: string;
  year: string;
  createdAt: string;
}

export interface LaundryDraftItem {
  uid: string;
  type: LaundryCategory;
  varIds: string[];
  satuanId: string;
  qty: number;
}

export interface PickerOption {
  value: string;
  label: string;
  sub?: string;
  dot?: string;
}

export interface ConfirmDialogState {
  title: string;
  desc: string;
  okLabel: string;
  okColor: string;
  onOk: () => void;
}
