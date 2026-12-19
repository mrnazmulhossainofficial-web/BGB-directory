import type { Unit, UnitAppointment, UnitBranch } from '../types/directory';
import { INITIAL_UNITS } from './sampleData';

function makeStandardAppointments(unit: Unit): UnitAppointment[] {
  return [
    {
      id: `appt-${unit.id}-co`,
      unitId: unit.id,
      titleEn: 'Commanding Officer (CO)',
      titleBn: 'Commanding Officer (CO)',
      shortCode: 'CO',
      rankEn: 'Lt Colonel',
      rankBn: 'Lt Colonel',
      seniorityOrder: 1,
      mobile: '',
      intercom: '',
      email: '',
    },
    {
      id: `appt-${unit.id}-2ic`,
      unitId: unit.id,
      titleEn: 'Second-in-Command (2IC)',
      titleBn: 'Second-in-Command (2IC)',
      shortCode: '2IC',
      rankEn: 'Major',
      rankBn: 'Major',
      seniorityOrder: 2,
      mobile: '',
      intercom: '',
      email: '',
    },
    {
      id: `appt-${unit.id}-adj`,
      unitId: unit.id,
      titleEn: 'Adjutant',
      titleBn: 'Adjutant',
      shortCode: 'Adjutant',
      rankEn: 'Major',
      rankBn: 'Major',
      seniorityOrder: 3,
      mobile: '',
      intercom: '',
      email: '',
    },
    {
      id: `appt-${unit.id}-qm`,
      unitId: unit.id,
      titleEn: 'Quarter Master (QM)',
      titleBn: 'Quarter Master (QM)',
      shortCode: 'QM',
      rankEn: 'Captain',
      rankBn: 'Captain',
      seniorityOrder: 4,
      mobile: '',
      intercom: '',
      email: '',
    },
  ];
}

function makeAppointmentsForUnit(unit: Unit): UnitAppointment[] {
  switch (unit.id) {
    case 'hq-pilkhana':
      return [
        {
          id: 'appt-hq-pilkhana-exchange',
          unitId: unit.id,
          titleEn: 'BGB HQ Exchange & Control',
          titleBn: 'BGB HQ Exchange & Control',
          shortCode: 'Exchange',
          rankEn: '',
          rankBn: '',
          seniorityOrder: 1,
          mobile: '01769600000',
          intercom: '9650001',
          email: '',
        },
      ];
    case 'hq-dg':
      return [
        {
          id: 'appt-hq-dg-dg',
          unitId: unit.id,
          titleEn: 'Director General (DG)',
          titleBn: 'Director General (DG)',
          shortCode: 'DG',
          rankEn: 'Major General',
          rankBn: 'Major General',
          seniorityOrder: 1,
          mobile: '',
          intercom: '9650100',
          email: '',
        },
        {
          id: 'appt-hq-dg-ps',
          unitId: unit.id,
          titleEn: 'PS to DG',
          titleBn: 'PS to DG',
          shortCode: 'PS',
          rankEn: '',
          rankBn: '',
          seniorityOrder: 2,
          mobile: '',
          intercom: '9650101',
          email: 'pstodg@bgb.gov.bd',
        },
        {
          id: 'appt-hq-dg-adc',
          unitId: unit.id,
          titleEn: 'ADC to DG',
          titleBn: 'ADC to DG',
          shortCode: 'ADC',
          rankEn: '',
          rankBn: '',
          seniorityOrder: 3,
          mobile: '01769600102',
          intercom: '9650102',
          email: 'adctodg@bgb.gov.bd',
        },
        {
          id: 'appt-hq-dg-aps',
          unitId: unit.id,
          titleEn: 'APS to DG',
          titleBn: 'APS to DG',
          shortCode: 'APS',
          rankEn: '',
          rankBn: '',
          seniorityOrder: 4,
          mobile: '',
          intercom: '9650103',
          email: 'apstodg@bgb.gov.bd',
        },
      ];
    case 'hq-adg':
      return [
        {
          id: 'appt-hq-adg-head',
          unitId: unit.id,
          titleEn: 'Additional Director General (HQ)',
          titleBn: 'Additional Director General (HQ)',
          shortCode: 'ADG HQ',
          rankEn: 'Brigadier General',
          rankBn: 'Brigadier General',
          seniorityOrder: 1,
          mobile: '01769600300',
          intercom: '9650300',
          email: 'adghq@bgb.gov.bd',
        },
        {
          id: 'appt-hq-adg-so',
          unitId: unit.id,
          titleEn: 'SO to ADG (HQ)',
          titleBn: 'SO to ADG (HQ)',
          shortCode: 'SO to ADG',
          rankEn: '',
          rankBn: '',
          seniorityOrder: 2,
          mobile: '01769600582',
          intercom: '9650582',
          email: 'sotoadghq@bgb.gov.bd',
        },
      ];
    case 'hq-ops':
      return [
        {
          id: 'appt-hq-ops-adg',
          unitId: unit.id,
          titleEn: 'Additional Director General (GS Branch)',
          titleBn: 'Additional Director General (GS Branch)',
          shortCode: 'ADG GS',
          rankEn: 'Brigadier General',
          rankBn: 'Brigadier General',
          seniorityOrder: 1,
          mobile: '',
          intercom: '9650110',
          email: '',
        },
        {
          id: 'appt-hq-ops-comm',
          unitId: unit.id,
          titleEn: 'Deputy Director General (Communication Wing)',
          titleBn: 'Deputy Director General (Communication Wing)',
          shortCode: 'DDG Comm',
          rankEn: '',
          rankBn: '',
          seniorityOrder: 2,
          mobile: '',
          intercom: '9650111',
          email: '',
        },
      ];
    case 'hq-admin':
      return [
        {
          id: 'appt-hq-admin-adg',
          unitId: unit.id,
          titleEn: 'Additional Director General (Administration)',
          titleBn: 'Additional Director General (Administration)',
          shortCode: 'ADG Admin',
          rankEn: 'Brigadier General',
          rankBn: 'Brigadier General',
          seniorityOrder: 1,
          mobile: '',
          intercom: '9650120',
          email: 'adgadmin@bgb.gov.bd',
        },
        {
          id: 'appt-hq-admin-dir1',
          unitId: unit.id,
          titleEn: 'Director (Admin-1)',
          titleBn: 'Director (Admin-1)',
          shortCode: 'Dir Admin-1',
          rankEn: '',
          rankBn: '',
          seniorityOrder: 2,
          mobile: '01769600121',
          intercom: '9650121',
          email: 'diradmin@bgb.gov.bd',
        },
        {
          id: 'appt-hq-admin-dir2',
          unitId: unit.id,
          titleEn: 'Director (Admin-2)',
          titleBn: 'Director (Admin-2)',
          shortCode: 'Dir Admin-2',
          rankEn: '',
          rankBn: '',
          seniorityOrder: 3,
          mobile: '01669600029',
          intercom: '9650168',
          email: '',
        },
      ];
    case 'hq-log':
      return [
        {
          id: 'appt-hq-log-ddg',
          unitId: unit.id,
          titleEn: 'Deputy Director General (Logistics)',
          titleBn: 'Deputy Director General (Logistics)',
          shortCode: 'DDG Log',
          rankEn: '',
          rankBn: '',
          seniorityOrder: 1,
          mobile: '',
          intercom: '9650282',
          email: '',
        },
        ...makeStandardAppointments(unit),
      ];
    case 'hq-med':
      return [
        {
          id: 'appt-hq-med-adg',
          unitId: unit.id,
          titleEn: 'Additional Director General (Medical)',
          titleBn: 'Additional Director General (Medical)',
          shortCode: 'ADG Med',
          rankEn: '',
          rankBn: '',
          seniorityOrder: 1,
          mobile: '',
          intercom: '9650130',
          email: '',
        },
        ...makeStandardAppointments(unit),
      ];
    case 'hq-const':
      return [
        {
          id: 'appt-hq-const-ddg',
          unitId: unit.id,
          titleEn: 'Deputy Director General (Construction)',
          titleBn: 'Deputy Director General (Construction)',
          shortCode: 'DDG Const',
          rankEn: '',
          rankBn: '',
          seniorityOrder: 1,
          mobile: '',
          intercom: '9650301',
          email: '',
        },
        ...makeStandardAppointments(unit),
      ];
    case 'hq-media':
      return [
        {
          id: 'appt-hq-media-pro',
          unitId: unit.id,
          titleEn: 'Public Relations Officer (PRO)',
          titleBn: 'Public Relations Officer (PRO)',
          shortCode: 'PRO',
          rankEn: '',
          rankBn: '',
          seniorityOrder: 1,
          mobile: '01769600338',
          intercom: '9650338',
          email: 'probgb@bgb.gov.bd',
        },
      ];
    default:
      return makeStandardAppointments(unit);
  }
}

function makeBranchesForUnit(unit: Unit): UnitBranch[] {
  const isHqExchange = unit.id === 'hq-pilkhana';
  return [
    {
      id: `br-${unit.id}-gs`,
      unitId: unit.id,
      category: 'gs',
      nameEn: 'GS Branch',
      nameBn: 'GS Branch',
      deskEn: 'Operations, Training & Intelligence',
      deskBn: 'Operations, Training & Intelligence',
      mobile: '',
      tnt: '',
      email: '',
    },
    {
      id: `br-${unit.id}-admin`,
      unitId: unit.id,
      category: 'admin',
      nameEn: 'Admin Branch',
      nameBn: 'Admin Branch',
      deskEn: 'Administration & Personnel',
      deskBn: 'Administration & Personnel',
      mobile: '',
      tnt: '',
      email: '',
    },
    {
      id: `br-${unit.id}-q`,
      unitId: unit.id,
      category: 'q',
      nameEn: 'Q Branch',
      nameBn: 'Q Branch',
      deskEn: 'Quartermaster & Logistics',
      deskBn: 'Quartermaster & Logistics',
      mobile: '',
      tnt: '',
      email: '',
    },
    {
      id: `br-${unit.id}-record`,
      unitId: unit.id,
      category: 'record',
      nameEn: 'Record Branch',
      nameBn: 'Record Branch',
      deskEn: 'Service Records & Documentation',
      deskBn: 'Service Records & Documentation',
      mobile: '',
      tnt: '',
      email: '',
    },
    {
      id: `br-${unit.id}-ctrl`,
      unitId: unit.id,
      category: 'control_room',
      nameEn: 'Control Room',
      nameBn: 'Control Room',
      deskEn: isHqExchange ? 'BGB HQ Exchange & Control' : 'Duty Control Desk',
      deskBn: isHqExchange ? 'BGB HQ Exchange & Control' : 'Duty Control Desk',
      mobile: isHqExchange ? '01769600000' : '',
      tnt: isHqExchange ? '9650001' : '',
      email: '',
    },
  ];
}

export const INITIAL_APPOINTMENTS: UnitAppointment[] = INITIAL_UNITS.flatMap(
  makeAppointmentsForUnit
);

export const INITIAL_BRANCHES: UnitBranch[] = INITIAL_UNITS.flatMap(
  makeBranchesForUnit
);

export const SAMPLE_APPT_CSV_CONTENT = `unitCode,titleEn,titleBn,shortCode,rankEn,rankBn,mobile,intercom,email
BGB-HQ,Staff Officer,Staff Officer,SO,Major,Major,,,
2 BGB,Medical Officer (RMO),Medical Officer (RMO),RMO,Captain,Captain,,,`;
