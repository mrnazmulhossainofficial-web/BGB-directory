import type { Language, Officer, Unit } from '../types/directory';

export function getGoogleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function getGoogleMapsSearchUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

export type ParsedCoordsResult =
  | { ok: true; lat: number; lng: number; source: string }
  | { ok: false; error: string };

const COORD_NUM = '(-?\\d{1,3}(?:\\.\\d+)?)';

function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Extracts latitude and longitude from common Google Maps URL formats
 * (!3d/!4d pin data, ?q=/query=/ll=/center=/destination=, @lat,lng) or raw "lat, lng" text.
 */
export function parseGoogleMapsCoords(rawInput: string): ParsedCoordsResult {
  const input = rawInput.trim();
  if (!input) {
    return { ok: false, error: 'Paste a Google Maps link or coordinate pair.' };
  }

  let decoded = input;
  try {
    decoded = decodeURIComponent(input);
  } catch {
    decoded = input;
  }

  // Shortened links require a redirect lookup blocked by CORS in browser clients
  if (/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(input)) {
    return {
      ok: false,
      error:
        'Short links cannot be expanded automatically. Open the link in Google Maps and paste the full browser URL containing @lat,lng.',
    };
  }

  // 1. Place pin parameters (!3dLAT!4dLNG) — most accurate for place links
  const bangRegex = new RegExp(`!3d${COORD_NUM}!4d${COORD_NUM}`);
  const bangMatch = decoded.match(bangRegex);
  if (bangMatch) {
    const lat = Number.parseFloat(bangMatch[1]);
    const lng = Number.parseFloat(bangMatch[2]);
    if (isValidLatLng(lat, lng)) {
      return { ok: true, lat, lng, source: 'Google Maps pin' };
    }
  }

  // 2. Explicit query parameters (?q=, ?query=, ?ll=, ?center=, ?destination=, ?sll=)
  const paramRegex = new RegExp(
    `[?&](?:q|query|ll|sll|center|destination)=${COORD_NUM}\\s*[,+\\s]\\s*${COORD_NUM}`,
    'i'
  );
  const paramMatch = decoded.match(paramRegex);
  if (paramMatch) {
    const lat = Number.parseFloat(paramMatch[1]);
    const lng = Number.parseFloat(paramMatch[2]);
    if (isValidLatLng(lat, lng)) {
      return { ok: true, lat, lng, source: 'Google Maps query' };
    }
  }

  // 3. Path viewport format (/@lat,lng,zoom)
  const atRegex = new RegExp(`@${COORD_NUM}\\s*,\\s*${COORD_NUM}`);
  const atMatch = decoded.match(atRegex);
  if (atMatch) {
    const lat = Number.parseFloat(atMatch[1]);
    const lng = Number.parseFloat(atMatch[2]);
    if (isValidLatLng(lat, lng)) {
      return { ok: true, lat, lng, source: 'Google Maps URL' };
    }
  }

  // 4. Raw coordinate pair ("23.7330, 90.3710" or "23.7330 90.3710")
  const rawRegex = new RegExp(`^\\s*${COORD_NUM}\\s*[,\\s]\\s*${COORD_NUM}\\s*$`);
  const rawMatch = decoded.match(rawRegex);
  if (rawMatch) {
    const lat = Number.parseFloat(rawMatch[1]);
    const lng = Number.parseFloat(rawMatch[2]);
    if (isValidLatLng(lat, lng)) {
      return { ok: true, lat, lng, source: 'Coordinates' };
    }
  }

  return {
    ok: false,
    error:
      'Could not find coordinates. Use a link like https://www.google.com/maps/@23.733,90.371,17z or ?q=23.733,90.371.',
  };
}

export function formatPhoneHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

export function formatSmsHref(phone: string): string {
  return `sms:${phone.replace(/[^\d+]/g, '')}`;
}

export function formatWhatsAppHref(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  const normalized =
    digits.startsWith('880') && digits.length === 13
      ? `0${digits.slice(3)}`
      : digits;
  if (!/^01\d{9}$/.test(normalized)) {
    return null;
  }
  return `https://wa.me/880${normalized.slice(1)}`;
}

export function hasValidCoords<T extends { lat?: number | null; lng?: number | null }>(
  unit: T | null | undefined
): unit is T & { lat: number; lng: number } {
  return Boolean(
    unit &&
      typeof unit.lat === 'number' &&
      Number.isFinite(unit.lat) &&
      typeof unit.lng === 'number' &&
      Number.isFinite(unit.lng)
  );
}

export function hasPhoneNumber(phone: string | null | undefined): boolean {
  return Boolean(phone && phone.trim().replace(/\D/g, '').length > 0);
}

export function formatCoords(lat: number, lng: number): string {
  return `${lat.toFixed(5)}° N, ${lng.toFixed(5)}° E`;
}

export function toBanglaDigits(input: string | number): string {
  const digits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(input).replace(/\d/g, (d) => digits[Number(d)]);
}

export function formatCount(value: number, lang: Language): string {
  return lang === 'bn' ? toBanglaDigits(value) : String(value);
}

export function getUnitName(unit: Unit | undefined, lang: Language): string {
  if (!unit) return lang === 'bn' ? 'অনির্ধারিত' : 'Unassigned';
  return lang === 'bn' ? unit.nameBn : unit.nameEn;
}

export function getOfficerName(officer: Officer, lang: Language): string {
  return lang === 'bn' ? officer.nameBn : officer.nameEn;
}

export function getOfficerSecondaryName(officer: Officer, lang: Language): string {
  return lang === 'bn' ? officer.nameEn : officer.nameBn;
}

export function getOfficerRank(officer: Officer, lang: Language): string {
  return lang === 'bn' ? officer.rankBn : officer.rankEn;
}

export function getOfficerAppointment(officer: Officer, lang: Language): string {
  return lang === 'bn' ? officer.appointmentBn : officer.appointmentEn;
}

export function getUnitHierarchyPath(
  unit: Unit,
  unitById: Record<string, Unit>,
  lang: Language
): string[] {
  const path: string[] = [];
  let cursor: Unit | undefined = unit;
  let guard = 0;
  while (cursor && guard < 8) {
    path.unshift(lang === 'bn' ? cursor.nameBn : cursor.nameEn);
    cursor = cursor.parentId ? unitById[cursor.parentId] : undefined;
    guard += 1;
  }
  return path;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
}

export interface ParsedCsvOfficer {
  serviceNumber: string;
  rankEn: string;
  rankBn: string;
  nameEn: string;
  nameBn: string;
  appointmentEn: string;
  appointmentBn: string;
  unitCode: string;
  mobile: string;
  intercom: string;
  email: string;
  valid: boolean;
  error?: string;
}

export function parseCsvOfficers(
  csvText: string,
  validUnitCodes: Record<string, Unit>
): ParsedCsvOfficer[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const firstLower = lines[0].toLowerCase();
  const dataLines = firstLower.includes('service') || firstLower.includes('name')
    ? lines.slice(1)
    : lines;

  return dataLines.map((line) => {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const [
      serviceNumber = '',
      rankEn = 'Major',
      rankBn = 'মেজর',
      nameEn = '',
      nameBn = '',
      appointmentEn = 'Staff Officer',
      appointmentBn = 'স্টাফ অফিসার',
      unitCode = 'BGB-HQ',
      mobile = '',
      intercom = '',
      email = '',
    ] = cols;

    let valid = true;
    let error: string | undefined;

    if (!serviceNumber || !nameEn || !mobile) {
      valid = false;
      error = 'Missing service number, name, or mobile';
    } else if (!validUnitCodes[unitCode]) {
      valid = false;
      error = `Unknown unit code: ${unitCode}`;
    }

    return {
      serviceNumber,
      rankEn,
      rankBn: rankBn || rankEn,
      nameEn,
      nameBn: nameBn || nameEn,
      appointmentEn,
      appointmentBn: appointmentBn || appointmentEn,
      unitCode,
      mobile,
      intercom,
      email: email || `${serviceNumber.toLowerCase().replace(/[^a-z0-9]/g, '')}@bgb.gov.bd`,
      valid,
      error,
    };
  });
}

export function getRankOrder(rankEn: string): number {
  const r = rankEn.toLowerCase();
  if (r.includes('major general')) return 1;
  if (r.includes('brigadier')) return 2;
  if (r.includes('lt col') || r.includes('lieutenant col')) return 4;
  if (r.includes('colonel')) return 3;
  if (r.includes('subedar major')) return 7;
  if (r.includes('naib subedar')) return 9;
  if (r.includes('subedar')) return 8;
  if (r.includes('major')) return 5;
  if (r.includes('captain')) return 6;
  return 10;
}

export function getParentFormationLabel(
  unit: Unit,
  unitById: Record<string, Unit>,
  lang: Language
): string {
  const parents: string[] = [];
  let cursor = unit.parentId ? unitById[unit.parentId] : undefined;
  let guard = 0;
  while (cursor && guard < 6) {
    parents.push(lang === 'bn' ? cursor.nameBn : cursor.nameEn);
    cursor = cursor.parentId ? unitById[cursor.parentId] : undefined;
    guard += 1;
  }
  return parents.join(' / ');
}

export interface ParsedCsvAppointment {
  unitCode: string;
  titleEn: string;
  titleBn: string;
  shortCode: string;
  rankEn: string;
  rankBn: string;
  mobile: string;
  intercom: string;
  email: string;
  valid: boolean;
  error?: string;
}

export function parseCsvAppointments(
  csvText: string,
  validUnitCodes: Record<string, Unit>
): ParsedCsvAppointment[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const firstLower = lines[0].toLowerCase();
  const dataLines =
    firstLower.includes('unitcode') || firstLower.includes('titleen')
      ? lines.slice(1)
      : lines;

  return dataLines.map((line) => {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const [
      unitCode = '',
      titleEn = '',
      titleBn = '',
      shortCode = '',
      rankEn = 'Major',
      rankBn = 'মেজর',
      mobile = '',
      intercom = '',
      email = '',
    ] = cols;

    let valid = true;
    let error: string | undefined;

    if (!unitCode || !titleEn || !mobile) {
      valid = false;
      error = 'Missing unitCode, titleEn, or mobile';
    } else if (!validUnitCodes[unitCode]) {
      valid = false;
      error = `Unknown unit code: ${unitCode}`;
    }

    return {
      unitCode,
      titleEn,
      titleBn: titleBn || titleEn,
      shortCode: shortCode || titleEn.slice(0, 8),
      rankEn,
      rankBn: rankBn || rankEn,
      mobile,
      intercom,
      email:
        email ||
        `${shortCode.toLowerCase().replace(/[^a-z0-9]/g, '') || 'desk'}.${unitCode
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '')}@bgb.gov.bd`,
      valid,
      error,
    };
  });
}

export function matchesSearchTerm(query: string, fields: Array<string | undefined>): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return false;
  return fields.some((f) => (f ? f.toLowerCase().includes(q) : false));
}

