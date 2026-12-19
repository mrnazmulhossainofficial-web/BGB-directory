export type Language = 'en' | 'bn';

export type UnitCategory = 'hq' | 'field';

export type UnitType =
  | 'hq'
  | 'hq_branch'
  | 'hq_directorate'
  | 'hq_wing'
  | 'region'
  | 'sector'
  | 'battalion'
  | 'bop';

export type BranchCategory =
  | 'gs'
  | 'admin'
  | 'q'
  | 'record'
  | 'signal_mt'
  | 'control_room';

export interface Unit {
  id: string;
  code: string;
  nameEn: string;
  nameBn: string;
  category: UnitCategory;
  type: UnitType;
  parentId: string | null;
  regionId?: string | null;
  sectorId?: string | null;
  battalionId?: string | null;
  lat?: number | null;
  lng?: number | null;
  addressEn: string;
  addressBn: string;
  phone: string;
  tnt?: string;
  email?: string;
  isControlRoom?: boolean;
}

export interface UnitAppointment {
  id: string;
  unitId: string;
  titleEn: string;
  titleBn: string;
  shortCode: string;
  rankEn: string;
  rankBn: string;
  seniorityOrder: number;
  mobile: string;
  intercom: string;
  email: string;
}

export interface UnitBranch {
  id: string;
  unitId: string;
  category: BranchCategory;
  nameEn: string;
  nameBn: string;
  deskEn: string;
  deskBn: string;
  mobile: string;
  tnt: string;
  email: string;
}

export interface Officer {
  id: string;
  serviceNumber: string;
  rankEn: string;
  rankBn: string;
  rankOrder: number;
  nameEn: string;
  nameBn: string;
  appointmentEn: string;
  appointmentBn: string;
  unitId: string;
  mobile: string;
  intercom: string;
  email: string;
  isControlRoomDuty?: boolean;
}

export interface ControlRoom {
  id: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  phone: string;
  tnt: string;
  unitId: string;
  priority: 'critical' | 'high';
  lat?: number;
  lng?: number;
}

export interface TransferRecord {
  id: string;
  officerId: string;
  officerNameEn: string;
  officerNameBn: string;
  serviceNumber: string;
  fromUnitId: string;
  toUnitId: string;
  newAppointmentEn?: string;
  newAppointmentBn?: string;
  orderRef: string;
  effectiveDate: string;
  timestamp: string;
}

export type AppTab = 'directory' | 'chain' | 'map' | 'favorites' | 'admin';

export type ViewMode = 'grid' | 'table';
