import type {
  ControlRoom,
  TransferRecord,
  Unit,
  UnitAppointment,
  UnitBranch,
} from '../types/directory';

export interface DirectoryBackupData {
  units: Unit[];
  appointments: UnitAppointment[];
  branches: UnitBranch[];
  controlRooms: ControlRoom[];
  favorites: string[];
  transfers: TransferRecord[];
  adminPin?: string;
}

export interface DirectoryBackupFile {
  app: string;
  schemaVersion: number;
  exportedAt: string;
  data: DirectoryBackupData;
}

export function getBackupFilename(date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `BGB_Directory_Backup_${yyyy}-${mm}-${dd}.json`;
}

export function buildBackupPayload(
  data: DirectoryBackupData
): DirectoryBackupFile {
  return {
    app: 'BGB Digital Telephone Directory & Unit Locator',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    data: {
      units: data.units,
      appointments: data.appointments,
      branches: data.branches,
      controlRooms: data.controlRooms,
      favorites: data.favorites,
      transfers: data.transfers,
      adminPin: data.adminPin,
    },
  };
}

export function downloadBackupJson(data: DirectoryBackupData): string {
  const filename = getBackupFilename();
  const payload = buildBackupPayload(data);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

export type ParseBackupResult =
  | {
      ok: true;
      backup: DirectoryBackupFile;
    }
  | {
      ok: false;
      error: string;
    };

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Parses and validates an uploaded JSON backup file.
 * Supports both the wrapped `{ app, schemaVersion, exportedAt, data }` format
 * and a flat `{ units, appointments, branches, ... }` object.
 */
export function parseBackupJson(rawText: string): ParseBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'Invalid JSON file. Please select a valid BGB directory backup file.',
    };
  }

  if (!isObjectRecord(parsed)) {
    return {
      ok: false,
      error: 'Backup file format is invalid. Expected a JSON object.',
    };
  }

  const candidateData = isObjectRecord(parsed.data) ? parsed.data : parsed;
  const units = candidateData.units;
  const appointments = candidateData.appointments;
  const branches = candidateData.branches;
  const controlRooms = candidateData.controlRooms;
  const favorites = candidateData.favorites;
  const transfers = candidateData.transfers;
  const adminPin = candidateData.adminPin;

  if (!Array.isArray(units) || units.length === 0) {
    return {
      ok: false,
      error: 'Backup file is missing a valid "units" list.',
    };
  }

  const validUnits = units.every(
    (u) => isObjectRecord(u) && typeof u.id === 'string' && typeof u.nameEn === 'string'
  );
  if (!validUnits) {
    return {
      ok: false,
      error: 'One or more unit records in this backup file are corrupted.',
    };
  }

  if (!Array.isArray(appointments) || !Array.isArray(branches)) {
    return {
      ok: false,
      error: 'Backup file must contain valid "appointments" and "branches" arrays.',
    };
  }

  const safeControlRooms = Array.isArray(controlRooms)
    ? (controlRooms as ControlRoom[])
    : [];
  const safeFavorites = Array.isArray(favorites)
    ? favorites.filter((f): f is string => typeof f === 'string')
    : [];
  const safeTransfers = Array.isArray(transfers)
    ? (transfers as TransferRecord[])
    : [];
  const safeAdminPin =
    typeof adminPin === 'string' && /^\d{4,8}$/.test(adminPin.trim())
      ? adminPin.trim()
      : undefined;

  const exportedAt =
    typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '';

  return {
    ok: true,
    backup: {
      app:
        typeof parsed.app === 'string'
          ? parsed.app
          : 'BGB Digital Telephone Directory & Unit Locator',
      schemaVersion:
        typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 1,
      exportedAt,
      data: {
        units: units as Unit[],
        appointments: appointments as UnitAppointment[],
        branches: branches as UnitBranch[],
        controlRooms: safeControlRooms,
        favorites: safeFavorites,
        transfers: safeTransfers,
        adminPin: safeAdminPin,
      },
    },
  };
}
