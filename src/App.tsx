import { APIProvider } from '@vis.gl/react-google-maps';
import {
  Building2,
  Copy,
  Download,
  KeyRound,
  Lock,
  MapPin,
  MessageSquare,
  Phone,
  RotateCcw,
  ShieldCheck,
  Star,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { AdminPinModal } from './components/AdminPinModal';
import { ChainOfCommand, type DirectoryFilterRequest } from './components/ChainOfCommand';
import { ControlRoomModal } from './components/ControlRoomModal';
import { ControlRoomsBar } from './components/ControlRoomsBar';
import { ResetConfirmModal, RestoreConfirmModal } from './components/DataConfirmModal';
import { FilterBar, type FilterState } from './components/FilterBar';
import { Header } from './components/Header';
import { MapModal } from './components/MapModal';
import { Toast } from './components/Toast';
import { TransferModal } from './components/TransferModal';
import { UnitCard } from './components/UnitCard';
import { UnitCompactTable } from './components/UnitCompactTable';
import { UnitDetailsModal } from './components/UnitDetailsModal';
import { UnitMapDirectory } from './components/UnitMapDirectory';
import { CONTROL_ROOMS, INITIAL_UNITS } from './data/sampleData';
import {
  INITIAL_APPOINTMENTS,
  INITIAL_BRANCHES,
} from './data/unitDirectoryData';
import { BRANCH_CATEGORY_LABELS, TEXT } from './data/translations';
import type {
  AppTab,
  ControlRoom,
  Language,
  TransferRecord,
  Unit,
  UnitAppointment,
  UnitBranch,
  ViewMode,
} from './types/directory';
import {
  copyToClipboard,
  formatCount,
  formatPhoneHref,
  formatSmsHref,
  formatWhatsAppHref,
  getUnitName,
  hasPhoneNumber,
  matchesSearchTerm,
} from './utils/formatters';
import {
  downloadBackupJson,
  parseBackupJson,
  type DirectoryBackupFile,
} from './utils/backup';
import { WhatsAppIcon } from './components/WhatsAppIcon';

const STORAGE_KEYS = {
  units: 'bgb_dir_units_v3',
  appointments: 'bgb_dir_appts_v3',
  branches: 'bgb_dir_branches_v3',
  favorites: 'bgb_dir_favs_v3',
  transfers: 'bgb_dir_transfers_v3',
  controlRooms: 'bgb_dir_control_rooms_v2',
  adminPin: 'bgb_dir_admin_pin_v1',
};

const DEFAULT_ADMIN_PIN = '1234';

const EMPTY_FILTERS: FilterState = {
  search: '',
  category: 'all',
  hqWingId: '',
  regionId: '',
  sectorId: '',
  battalionId: '',
  rankEn: '',
  unitType: '',
};

const DEFAULT_FAVORITES = [
  'appt:appt-hq-pilkhana-exchange',
  'appt:appt-hq-dg-adc',
  'appt:appt-hq-adg-head',
  'appt:appt-hq-media-pro',
];

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as
  | string
  | undefined;

function loadFromStorage<T>(
  key: string,
  fallback: T,
  validate?: (value: unknown) => value is T
): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (validate && !validate(parsed)) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const lang: Language = 'en';
  const [activeTab, setActiveTab] = useState<AppTab>('directory');
  const [adminMode, setAdminMode] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const [units, setUnits] = useState<Unit[]>(() =>
    loadFromStorage<Unit[]>(STORAGE_KEYS.units, INITIAL_UNITS, (v): v is Unit[] => Array.isArray(v) && v.length > 0)
  );
  const [appointments, setAppointments] = useState<UnitAppointment[]>(() =>
    loadFromStorage<UnitAppointment[]>(
      STORAGE_KEYS.appointments,
      INITIAL_APPOINTMENTS,
      (v): v is UnitAppointment[] => Array.isArray(v)
    )
  );
  const [branches, setBranches] = useState<UnitBranch[]>(() =>
    loadFromStorage<UnitBranch[]>(
      STORAGE_KEYS.branches,
      INITIAL_BRANCHES,
      (v): v is UnitBranch[] => Array.isArray(v)
    )
  );
  const [favorites, setFavorites] = useState<string[]>(() =>
    loadFromStorage<string[]>(
      STORAGE_KEYS.favorites,
      DEFAULT_FAVORITES,
      (v): v is string[] => Array.isArray(v) && v.every((i) => typeof i === 'string')
    )
  );
  const [transfers, setTransfers] = useState<TransferRecord[]>(() =>
    loadFromStorage<TransferRecord[]>(
      STORAGE_KEYS.transfers,
      [],
      (v): v is TransferRecord[] => Array.isArray(v)
    )
  );
  const [controlRooms, setControlRooms] = useState<ControlRoom[]>(() =>
    loadFromStorage<ControlRoom[]>(
      STORAGE_KEYS.controlRooms,
      CONTROL_ROOMS,
      (v): v is ControlRoom[] => Array.isArray(v)
    )
  );
  const [adminPin, setAdminPin] = useState<string>(() => {
    const saved = loadFromStorage<string>(
      STORAGE_KEYS.adminPin,
      DEFAULT_ADMIN_PIN,
      (v): v is string => typeof v === 'string' && v.trim().length > 0
    );
    return saved.trim();
  });

  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [detailsUnitId, setDetailsUnitId] = useState<string | null>(null);
  const [mapUnitId, setMapUnitId] = useState<string | null>(null);
  const [customMapUnit, setCustomMapUnit] = useState<Unit | null>(null);
  const [transferAppt, setTransferAppt] = useState<UnitAppointment | null>(null);
  const [pinModalMode, setPinModalMode] = useState<'verify' | 'change' | null>(
    null
  );
  const [isControlRoomModalOpen, setIsControlRoomModalOpen] = useState(false);
  const [editingControlRoom, setEditingControlRoom] =
    useState<ControlRoom | null>(null);
  const [pendingRestore, setPendingRestore] = useState<{
    backup: DirectoryBackupFile;
    fileName: string;
  } | null>(null);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const restoreFileInputRef = useRef<HTMLInputElement>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const t = TEXT[lang];

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.units, JSON.stringify(units));
    } catch {
      // ignore
    }
  }, [units]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.appointments,
        JSON.stringify(appointments)
      );
    } catch {
      // ignore
    }
  }, [appointments]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.branches, JSON.stringify(branches));
    } catch {
      // ignore
    }
  }, [branches]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.favorites,
        JSON.stringify(favorites)
      );
    } catch {
      // ignore
    }
  }, [favorites]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.transfers,
        JSON.stringify(transfers)
      );
    } catch {
      // ignore
    }
  }, [transfers]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.controlRooms,
        JSON.stringify(controlRooms)
      );
    } catch {
      // ignore
    }
  }, [controlRooms]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.adminPin, JSON.stringify(adminPin));
    } catch {
      // ignore
    }
  }, [adminPin]);

  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () =>
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2200);
  }, []);

  const handleCopy = useCallback(
    async (text: string, message: string) => {
      const ok = await copyToClipboard(text);
      if (ok) showToast(message);
    },
    [showToast]
  );

  const unitById = useMemo(() => {
    const record: Record<string, Unit> = {};
    for (const u of units) {
      record[u.id] = u;
    }
    return record;
  }, [units]);

  const appointmentsByUnit = useMemo(() => {
    const grouped: Record<string, UnitAppointment[]> = {};
    for (const a of appointments) {
      if (!grouped[a.unitId]) grouped[a.unitId] = [];
      grouped[a.unitId].push(a);
    }
    for (const unitId of Object.keys(grouped)) {
      grouped[unitId].sort((x, y) => x.seniorityOrder - y.seniorityOrder);
    }
    return grouped;
  }, [appointments]);

  const branchesByUnit = useMemo(() => {
    const grouped: Record<string, UnitBranch[]> = {};
    for (const b of branches) {
      if (!grouped[b.unitId]) grouped[b.unitId] = [];
      grouped[b.unitId].push(b);
    }
    return grouped;
  }, [branches]);

  const appointmentCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of appointments) {
      counts[a.unitId] = (counts[a.unitId] ?? 0) + 1;
    }
    return counts;
  }, [appointments]);

  const branchCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const b of branches) {
      counts[b.unitId] = (counts[b.unitId] ?? 0) + 1;
    }
    return counts;
  }, [branches]);

  const contactCountByUnit = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const u of units) {
      counts[u.id] = (appointmentCounts[u.id] ?? 0) + (branchCounts[u.id] ?? 0);
    }
    return counts;
  }, [units, appointmentCounts, branchCounts]);

  const battalionsCount = useMemo(
    () => units.filter((u) => u.type === 'battalion').length,
    [units]
  );

  const totalContactsCount = appointments.length + branches.length;

  // Smart Search & Cascading Formation Filtering
  const filteredUnitEntries = useMemo(() => {
    const query = filters.search.trim();
    const results: Array<{
      unit: Unit;
      matchedAppointmentIds: string[];
      matchedBranchIds: string[];
      unitHeaderMatched: boolean;
    }> = [];

    for (const unit of units) {
      // Formation cascading filters
      if (filters.category !== 'all' && unit.category !== filters.category) {
        continue;
      }
      if (filters.unitType && unit.type !== filters.unitType) {
        continue;
      }
      if (filters.hqWingId && unit.id !== filters.hqWingId) {
        continue;
      }
      if (filters.regionId) {
        const matchReg =
          unit.id === filters.regionId ||
          unit.regionId === filters.regionId ||
          unit.parentId === filters.regionId;
        if (!matchReg) continue;
      }
      if (filters.sectorId) {
        const matchSec =
          unit.id === filters.sectorId ||
          unit.sectorId === filters.sectorId ||
          unit.parentId === filters.sectorId;
        if (!matchSec) continue;
      }
      if (filters.battalionId) {
        const matchBn =
          unit.id === filters.battalionId ||
          unit.battalionId === filters.battalionId ||
          unit.parentId === filters.battalionId;
        if (!matchBn) continue;
      }

      const unitAppts = appointmentsByUnit[unit.id] ?? [];
      const unitBranches = branchesByUnit[unit.id] ?? [];

      // Rank filter checks whether the unit has at least one appointment of that rank
      if (filters.rankEn) {
        const hasRank = unitAppts.some((a) => a.rankEn === filters.rankEn);
        if (!hasRank) continue;
      }

      if (!query) {
        results.push({
          unit,
          matchedAppointmentIds: [],
          matchedBranchIds: [],
          unitHeaderMatched: false,
        });
        continue;
      }

      const parentNameEn = unit.parentId ? unitById[unit.parentId]?.nameEn : '';
      const parentNameBn = unit.parentId ? unitById[unit.parentId]?.nameBn : '';

      const unitHeaderMatched = matchesSearchTerm(query, [
        unit.nameEn,
        unit.nameBn,
        unit.code,
        unit.addressEn,
        unit.addressBn,
        unit.phone,
        unit.tnt,
        unit.email,
        parentNameEn,
        parentNameBn,
      ]);

      const matchedAppointmentIds = unitAppts
        .filter((a) =>
          matchesSearchTerm(query, [
            a.titleEn,
            a.titleBn,
            a.shortCode,
            a.rankEn,
            a.rankBn,
            a.mobile,
            a.intercom,
            a.email,
          ])
        )
        .map((a) => a.id);

      const matchedBranchIds = unitBranches
        .filter((b) =>
          matchesSearchTerm(query, [
            b.nameEn,
            b.nameBn,
            b.deskEn,
            b.deskBn,
            BRANCH_CATEGORY_LABELS[b.category].en,
            BRANCH_CATEGORY_LABELS[b.category].bn,
            b.mobile,
            b.tnt,
            b.email,
          ])
        )
        .map((b) => b.id);

      if (
        unitHeaderMatched ||
        matchedAppointmentIds.length > 0 ||
        matchedBranchIds.length > 0
      ) {
        results.push({
          unit,
          matchedAppointmentIds,
          matchedBranchIds,
          unitHeaderMatched,
        });
      }
    }

    // Prioritize direct unit matches or units with most matched rows when searching
    if (query) {
      results.sort((a, b) => {
        const scoreA =
          (a.unitHeaderMatched ? 10 : 0) +
          a.matchedAppointmentIds.length +
          a.matchedBranchIds.length;
        const scoreB =
          (b.unitHeaderMatched ? 10 : 0) +
          b.matchedAppointmentIds.length +
          b.matchedBranchIds.length;
        return scoreB - scoreA;
      });
    }

    return results;
  }, [units, unitById, appointmentsByUnit, branchesByUnit, filters]);

  // Favorites list combining bookmarked Appointments & Branches
  const favoriteItems = useMemo(() => {
    const items: Array<{
      favKey: string;
      kind: 'appointment' | 'branch';
      unit: Unit;
      title: string;
      subtitle: string;
      phone: string;
      tnt?: string;
      email: string;
    }> = [];

    for (const key of favorites) {
      if (key.startsWith('appt:')) {
        const id = key.slice(5);
        const appt = appointments.find((a) => a.id === id);
        if (appt && unitById[appt.unitId]) {
          items.push({
            favKey: key,
            kind: 'appointment',
            unit: unitById[appt.unitId],
            title: appt.titleEn,
            subtitle: appt.rankEn,
            phone: appt.mobile,
            tnt: appt.intercom,
            email: appt.email,
          });
        }
      } else if (key.startsWith('branch:')) {
        const id = key.slice(7);
        const br = branches.find((b) => b.id === id);
        if (br && unitById[br.unitId]) {
          items.push({
            favKey: key,
            kind: 'branch',
            unit: unitById[br.unitId],
            title: br.nameEn,
            subtitle: BRANCH_CATEGORY_LABELS[br.category][lang],
            phone: br.mobile,
            tnt: br.tnt,
            email: br.email,
          });
        }
      }
    }
    return items;
  }, [favorites, appointments, branches, unitById, lang]);

  const selectedDetailsUnit = detailsUnitId
    ? unitById[detailsUnitId] ?? null
    : null;
  const selectedMapUnit =
    customMapUnit ?? (mapUnitId ? unitById[mapUnitId] ?? null : null);

  const handleToggleFavorite = (favKey: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(favKey);
      showToast(exists ? t.favRemovedToast : t.favAddedToast);
      return exists ? prev.filter((k) => k !== favKey) : [...prev, favKey];
    });
  };

  const handleLockAdmin = useCallback(() => {
    setAdminMode(false);
    setPinModalMode(null);
    setIsControlRoomModalOpen(false);
    setEditingControlRoom(null);
    if (activeTab === 'admin') {
      setActiveTab('directory');
    }
    showToast('Admin Mode locked');
  }, [activeTab, showToast]);

  const handleToggleAdmin = () => {
    if (adminMode) {
      handleLockAdmin();
    } else {
      setPinModalMode('verify');
    }
  };

  const handlePinVerified = () => {
    setAdminMode(true);
    setPinModalMode(null);
    showToast('Admin Mode unlocked');
  };

  const handlePinChanged = (newPin: string) => {
    setAdminPin(newPin);
    setPinModalMode(null);
    showToast('Admin PIN updated successfully');
  };

  const handleOpenControlRoomMap = (room: ControlRoom) => {
    const hasCoords =
      typeof room.lat === 'number' &&
      Number.isFinite(room.lat) &&
      typeof room.lng === 'number' &&
      Number.isFinite(room.lng);
    const linkedUnit = unitById[room.unitId];

    if (hasCoords) {
      setMapUnitId(null);
      setCustomMapUnit({
        id: linkedUnit?.id ?? `cr-map-${room.id}`,
        code: linkedUnit?.code ?? 'CTRL',
        nameEn: room.titleEn,
        nameBn: room.titleEn,
        category: linkedUnit?.category ?? 'hq',
        type: linkedUnit?.type ?? 'hq_branch',
        parentId: linkedUnit?.parentId ?? null,
        lat: room.lat as number,
        lng: room.lng as number,
        addressEn: linkedUnit?.addressEn ?? room.subtitleEn,
        addressBn: linkedUnit?.addressEn ?? room.subtitleEn,
        phone: room.phone,
        tnt: room.tnt || undefined,
        isControlRoom: true,
      });
    } else if (linkedUnit) {
      setCustomMapUnit(null);
      setMapUnitId(linkedUnit.id);
    }
  };

  const handleSaveControlRoom = (
    data: Omit<ControlRoom, 'id'> & { id?: string }
  ) => {
    if (data.id) {
      setControlRooms((prev) =>
        prev.map((cr) => (cr.id === data.id ? { ...cr, ...data, id: cr.id } : cr))
      );
      showToast('Emergency contact updated');
    } else {
      const created: ControlRoom = {
        ...data,
        id: `cr-${Date.now()}`,
      };
      setControlRooms((prev) => [created, ...prev]);
      showToast('Emergency contact added');
    }
    setIsControlRoomModalOpen(false);
    setEditingControlRoom(null);
  };

  const handleDeleteControlRoom = (roomId: string) => {
    setControlRooms((prev) => prev.filter((cr) => cr.id !== roomId));
    showToast('Emergency contact removed');
  };

  const handleAddUnit = (newUnit: Unit) => {
    setUnits((prev) => [...prev, newUnit]);
    showToast(t.unitAddedToast);
  };

  const handleUpdateUnit = (updated: Unit) => {
    setUnits((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    showToast(t.unitUpdatedToast);
  };

  const handleDeleteUnit = (unitId: string) => {
    if (unitId === 'hq-pilkhana') {
      showToast('Root BGB Headquarters cannot be deleted');
      return;
    }

    const removedApptIds = new Set(
      appointments.filter((a) => a.unitId === unitId).map((a) => a.id)
    );
    const removedBranchIds = new Set(
      branches.filter((b) => b.unitId === unitId).map((b) => b.id)
    );

    setUnits((prev) =>
      prev
        .filter((u) => u.id !== unitId)
        .map((u) => ({
          ...u,
          parentId: u.parentId === unitId ? 'hq-pilkhana' : u.parentId,
          regionId: u.regionId === unitId ? null : u.regionId,
          sectorId: u.sectorId === unitId ? null : u.sectorId,
          battalionId: u.battalionId === unitId ? null : u.battalionId,
        }))
    );
    setAppointments((prev) => prev.filter((a) => a.unitId !== unitId));
    setBranches((prev) => prev.filter((b) => b.unitId !== unitId));
    setFavorites((prev) =>
      prev.filter((k) => {
        if (k.startsWith('appt:')) return !removedApptIds.has(k.slice(5));
        if (k.startsWith('branch:')) return !removedBranchIds.has(k.slice(7));
        return true;
      })
    );
    if (detailsUnitId === unitId) setDetailsUnitId(null);
    if (mapUnitId === unitId) setMapUnitId(null);
    showToast('Unit removed from directory');
  };

  const handleAddAppointment = (newAppt: UnitAppointment) => {
    setAppointments((prev) => [...prev, newAppt]);
    showToast(t.apptAddedToast);
  };

  const handleSaveAppointment = (
    data: Omit<UnitAppointment, 'id'> & { id?: string }
  ) => {
    if (data.id) {
      setAppointments((prev) =>
        prev.map((a) => (a.id === data.id ? { ...a, ...data, id: a.id } : a))
      );
      showToast(t.apptUpdatedToast);
    } else {
      const created: UnitAppointment = {
        ...data,
        id: `appt-${Date.now()}`,
      };
      setAppointments((prev) => [...prev, created]);
      showToast(t.apptAddedToast);
    }
  };

  const handleAddBranch = (newBranch: UnitBranch) => {
    setBranches((prev) => [...prev, newBranch]);
    showToast(t.branchAddedToast);
  };

  const handleSaveBranch = (data: Omit<UnitBranch, 'id'> & { id?: string }) => {
    if (data.id) {
      setBranches((prev) =>
        prev.map((b) => (b.id === data.id ? { ...b, ...data, id: b.id } : b))
      );
      showToast(t.branchUpdatedToast);
    } else {
      const created: UnitBranch = {
        ...data,
        id: `br-${Date.now()}`,
      };
      setBranches((prev) => [...prev, created]);
      showToast(t.branchAddedToast);
    }
  };

  const handleImportAppointments = (imported: UnitAppointment[]) => {
    setAppointments((prev) => [...prev, ...imported]);
    showToast(`${t.importDoneToast} (${imported.length})`);
  };

  const handleDeleteAppointment = (apptId: string) => {
    setAppointments((prev) => prev.filter((a) => a.id !== apptId));
    setFavorites((prev) => prev.filter((k) => k !== `appt:${apptId}`));
    showToast(t.apptDeletedToast);
  };

  const handleDeleteBranch = (branchId: string) => {
    setBranches((prev) => prev.filter((b) => b.id !== branchId));
    setFavorites((prev) => prev.filter((k) => k !== `branch:${branchId}`));
    showToast(t.branchDeletedToast);
  };

  const handleConfirmTransfer = (payload: {
    appointmentId: string;
    toUnitId: string;
    newTitleEn?: string;
    newTitleBn?: string;
    orderRef: string;
    effectiveDate: string;
  }) => {
    const target = appointments.find((a) => a.id === payload.appointmentId);
    if (!target) return;

    const record: TransferRecord = {
      id: `tr-${Date.now()}`,
      officerId: target.id,
      officerNameEn: payload.newTitleEn ?? target.titleEn,
      officerNameBn: payload.newTitleBn ?? target.titleBn,
      serviceNumber: target.shortCode,
      fromUnitId: target.unitId,
      toUnitId: payload.toUnitId,
      orderRef: payload.orderRef,
      effectiveDate: payload.effectiveDate,
      timestamp: new Date().toISOString(),
    };

    setAppointments((prev) =>
      prev.map((a) =>
        a.id === target.id
          ? {
              ...a,
              unitId: payload.toUnitId,
              titleEn: payload.newTitleEn ?? a.titleEn,
              titleBn: payload.newTitleBn ?? a.titleBn,
            }
          : a
      )
    );
    setTransfers((prev) => [record, ...prev]);
    setTransferAppt(null);
    showToast(t.transferDoneToast);
  };

  const handleExportBackup = () => {
    const filename = downloadBackupJson({
      units,
      appointments,
      branches,
      controlRooms,
      favorites,
      transfers,
      adminPin,
    });
    showToast(`Backup downloaded: ${filename}`);
  };

  const handleRestoreFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseBackupJson(text);
      if (!result.ok) {
        showToast(result.error);
        return;
      }
      setPendingRestore({ backup: result.backup, fileName: file.name });
    };
    reader.onerror = () => {
      showToast('Could not read the selected file.');
    };
    reader.readAsText(file);
  };

  const handleConfirmRestore = (restoreAdminPin: boolean) => {
    if (!pendingRestore) return;
    const { data } = pendingRestore.backup;
    const restoredUnitIds = new Set(data.units.map((u) => u.id));

    setUnits(data.units);
    setAppointments(data.appointments);
    setBranches(data.branches);
    setControlRooms(data.controlRooms);
    setFavorites(data.favorites);
    setTransfers(data.transfers);
    if (restoreAdminPin && data.adminPin) {
      setAdminPin(data.adminPin);
    }

    if (detailsUnitId && !restoredUnitIds.has(detailsUnitId)) {
      setDetailsUnitId(null);
    }
    if (mapUnitId && !restoredUnitIds.has(mapUnitId)) {
      setMapUnitId(null);
    }
    setCustomMapUnit(null);
    setTransferAppt(null);
    setIsControlRoomModalOpen(false);
    setEditingControlRoom(null);
    setPendingRestore(null);

    showToast(
      `Backup restored (${data.units.length} units, ${data.appointments.length} appointments, ${data.branches.length} branches)`
    );
  };

  const handleResetDemo = () => {
    try {
      for (const key of Object.values(STORAGE_KEYS)) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // ignore
    }
    setUnits(INITIAL_UNITS);
    setAppointments(INITIAL_APPOINTMENTS);
    setBranches(INITIAL_BRANCHES);
    setFavorites(DEFAULT_FAVORITES);
    setTransfers([]);
    setControlRooms(CONTROL_ROOMS);
    setAdminPin(DEFAULT_ADMIN_PIN);
    setFilters(EMPTY_FILTERS);
    setDetailsUnitId(null);
    setMapUnitId(null);
    setCustomMapUnit(null);
    setTransferAppt(null);
    setIsControlRoomModalOpen(false);
    setEditingControlRoom(null);
    setPendingRestore(null);
    setIsResetModalOpen(false);
    showToast('Directory reset to default BGB data');
  };

  const handleFilterFromChain = (request: DirectoryFilterRequest) => {
    setFilters({
      ...EMPTY_FILTERS,
      category: request.category,
      hqWingId: request.hqWingId ?? '',
      regionId: request.regionId ?? '',
      sectorId: request.sectorId ?? '',
      battalionId: request.battalionId ?? '',
      unitType: request.unitType ?? '',
    });
    setActiveTab('directory');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const appContent = (
    <div className="min-h-screen flex flex-col bg-[#F4F6F5] text-slate-900">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-40 shadow-sm">
          <span>
            {t.quotaBannerBefore}{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              {t.quotaBannerLink}
            </a>{' '}
            {t.quotaBannerAfter}
          </span>
        </div>
      )}

      <Header
        lang={lang}
        activeTab={activeTab}
        adminMode={adminMode}
        favoritesCount={favoriteItems.length}
        onSelectTab={setActiveTab}
        onToggleAdmin={handleToggleAdmin}
      />

      {adminMode && (
        <div className="bg-amber-50 border-b border-amber-200/90">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-950">
              <ShieldCheck className="w-4 h-4 text-[#B45309] shrink-0" />
              <span>Admin Mode Active</span>
              <span className="hidden xl:inline font-normal text-amber-800">
                — Changes are auto-saved locally in this browser.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={restoreFileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleRestoreFileSelected}
              />
              <button
                type="button"
                onClick={handleExportBackup}
                className="h-8 px-3 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-xs font-semibold text-[#064E3B] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Backup (JSON)</span>
              </button>
              <button
                type="button"
                onClick={() => restoreFileInputRef.current?.click()}
                className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import / Restore (JSON)</span>
              </button>
              <button
                type="button"
                onClick={() => setIsResetModalOpen(true)}
                className="h-8 px-3 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-[#DC2626] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Default</span>
              </button>
              <button
                type="button"
                onClick={() => setPinModalMode('change')}
                className="h-8 px-3 rounded-lg border border-amber-300 bg-white hover:bg-amber-100 text-xs font-semibold text-amber-950 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Change PIN</span>
              </button>
              <button
                type="button"
                onClick={handleLockAdmin}
                className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock / Exit Admin</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {activeTab === 'directory' && (
          <>
            {/* Institutional Hero Header */}
            <section className="bg-[#064E3B] text-white rounded-2xl px-5 sm:px-7 py-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
              <div className="space-y-1.5 max-w-2xl">
                <h1 className="text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight leading-snug text-balance">
                  {t.heroTitle}
                </h1>
                <p className="text-sm text-emerald-100/85 leading-relaxed">
                  {t.heroSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-5 sm:gap-7 shrink-0 border-t border-emerald-800/80 pt-4 lg:border-t-0 lg:pt-0">
                <div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-[#F59E0B]">
                    {formatCount(units.length, lang)}
                  </div>
                  <div className="text-xs text-emerald-100/80 mt-0.5">
                    {t.unitsCount}
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-white">
                    {formatCount(totalContactsCount, lang)}
                  </div>
                  <div className="text-xs text-emerald-100/80 mt-0.5">
                    {t.contactsCount}
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold font-mono tabular-nums text-white">
                    {formatCount(battalionsCount, lang)}
                  </div>
                  <div className="text-xs text-emerald-100/80 mt-0.5">
                    battalions
                  </div>
                </div>
              </div>
            </section>

            {/* Pinned Emergency Control Rooms */}
            <ControlRoomsBar
              lang={lang}
              controlRooms={controlRooms}
              unitById={unitById}
              adminMode={adminMode}
              onCopy={handleCopy}
              onViewMap={handleOpenControlRoomMap}
              onAdd={() => {
                setEditingControlRoom(null);
                setIsControlRoomModalOpen(true);
              }}
              onEdit={(room) => {
                setEditingControlRoom(room);
                setIsControlRoomModalOpen(true);
              }}
              onDelete={handleDeleteControlRoom}
            />

            {/* Cascading Search & Hierarchical Filters */}
            <FilterBar
              lang={lang}
              filters={filters}
              units={units}
              resultCount={filteredUnitEntries.length}
              viewMode={viewMode}
              onChange={setFilters}
              onReset={() => setFilters(EMPTY_FILTERS)}
              onChangeViewMode={setViewMode}
            />

            {/* Unit-Centric Cards or Compact Table */}
            {filteredUnitEntries.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
                <Building2 className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
                <h3 className="text-sm font-semibold text-slate-900">
                  {t.noResultsTitle}
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  {t.noResultsDesc}
                </p>
                <button
                  type="button"
                  onClick={() => setFilters(EMPTY_FILTERS)}
                  className="mt-4 h-9 px-4 rounded-lg bg-[#064E3B] text-white text-xs font-semibold cursor-pointer"
                >
                  {t.resetFilters}
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredUnitEntries.map((entry) => (
                  <UnitCard
                    key={entry.unit.id}
                    unit={entry.unit}
                    unitById={unitById}
                    appointments={appointmentsByUnit[entry.unit.id] ?? []}
                    branches={branchesByUnit[entry.unit.id] ?? []}
                    matchedAppointmentIds={entry.matchedAppointmentIds}
                    matchedBranchIds={entry.matchedBranchIds}
                    searchQuery={filters.search}
                    lang={lang}
                    favorites={favorites}
                    onToggleFavorite={handleToggleFavorite}
                    onCopy={handleCopy}
                    onViewMap={(unitId) => {
                      setCustomMapUnit(null);
                      setMapUnitId(unitId);
                    }}
                    onOpenDetails={(unitId) => setDetailsUnitId(unitId)}
                  />
                ))}
              </div>
            ) : (
              <UnitCompactTable
                units={filteredUnitEntries.map((e) => e.unit)}
                unitById={unitById}
                appointmentCounts={appointmentCounts}
                branchCounts={branchCounts}
                lang={lang}
                onViewMap={(unitId) => {
                  setCustomMapUnit(null);
                  setMapUnitId(unitId);
                }}
                onOpenDetails={(unitId) => setDetailsUnitId(unitId)}
              />
            )}
          </>
        )}

        {activeTab === 'chain' && (
          <ChainOfCommand
            units={units}
            unitById={unitById}
            adminMode={adminMode}
            onOpenUnitDetails={(unitId) => setDetailsUnitId(unitId)}
            onFilterInDirectory={handleFilterFromChain}
            onAddUnit={handleAddUnit}
            onDeleteUnit={handleDeleteUnit}
          />
        )}

        {activeTab === 'map' && (
          <UnitMapDirectory
            units={units}
            contactCountByUnit={contactCountByUnit}
            lang={lang}
            hasMapsKey={Boolean(GOOGLE_MAPS_API_KEY)}
            quotaExceeded={quotaExceeded}
            onOpenUnitModal={(unitId) => {
              setCustomMapUnit(null);
              setMapUnitId(unitId);
            }}
          />
        )}

        {activeTab === 'favorites' && (
          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {t.navFavorites} ({formatCount(favoriteItems.length, lang)})
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Quick-dial appointments and internal branches bookmarked from Unit Cards.
              </p>
            </div>

            {favoriteItems.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
                <Star className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
                <h3 className="text-sm font-semibold text-slate-900">
                  {t.favoritesEmptyTitle}
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                  {t.favoritesEmptyDesc}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {favoriteItems.map((item) => (
                  <article
                    key={item.favKey}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3.5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-[#064E3B]">
                            {item.subtitle}
                          </div>
                          <h3 className="text-sm font-bold text-slate-900 mt-0.5">
                            {item.title}
                          </h3>
                          <button
                            type="button"
                            onClick={() => setDetailsUnitId(item.unit.id)}
                            className="text-xs text-slate-500 hover:text-[#064E3B] hover:underline mt-0.5 text-left cursor-pointer"
                          >
                            {getUnitName(item.unit, lang)}
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleFavorite(item.favKey)}
                          className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-[#B45309] inline-flex items-center justify-center shrink-0 cursor-pointer"
                          aria-label={t.removeFavorite}
                        >
                          <Star className="w-3.5 h-3.5" fill="#F59E0B" />
                        </button>
                      </div>

                      <div className="mt-3 text-xs font-mono tabular-nums space-y-0.5">
                        {hasPhoneNumber(item.phone) ? (
                          <div className="font-semibold text-slate-900">
                            {item.phone}
                          </div>
                        ) : (
                          <span className="font-sans inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-[11px] font-medium">
                            Not Added Yet
                          </span>
                        )}
                        <div className="text-slate-500">
                          TNT: {item.tnt || '—'}
                          {item.email ? ` · ${item.email}` : ''}
                        </div>
                      </div>
                    </div>

                    {(() => {
                      const hasPhone = hasPhoneNumber(item.phone);
                      const whatsappHref = hasPhone ? formatWhatsAppHref(item.phone) : null;
                      return (
                        <div
                          className={`grid gap-1.5 pt-2.5 border-t border-slate-100 ${
                            whatsappHref || !hasPhone ? 'grid-cols-5' : 'grid-cols-4'
                          }`}
                        >
                          {hasPhone ? (
                            <a
                              href={formatPhoneHref(item.phone)}
                              className="h-9 rounded-lg bg-[#064E3B] hover:bg-[#04392B] text-white text-xs font-medium inline-flex items-center justify-center gap-1"
                              title={t.call}
                              aria-label={`${t.call} ${item.title}`}
                            >
                              <Phone className="w-3.5 h-3.5 shrink-0" />
                              <span className={whatsappHref ? 'hidden 2xl:inline' : ''}>
                                {t.call}
                              </span>
                            </a>
                          ) : (
                            <span
                              aria-disabled="true"
                              className="h-9 rounded-lg bg-slate-100 text-slate-300 text-xs font-medium inline-flex items-center justify-center gap-1"
                              title="Not Added Yet"
                            >
                              <Phone className="w-3.5 h-3.5 shrink-0" />
                            </span>
                          )}
                          {hasPhone ? (
                            <a
                              href={formatSmsHref(item.phone)}
                              className="h-9 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1"
                              title={t.sms}
                              aria-label={`${t.sms} ${item.title}`}
                            >
                              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                              <span className={whatsappHref ? 'hidden 2xl:inline' : ''}>
                                {t.sms}
                              </span>
                            </a>
                          ) : (
                            <span
                              aria-disabled="true"
                              className="h-9 rounded-lg border border-slate-100 bg-slate-50 text-slate-300 text-xs font-medium inline-flex items-center justify-center gap-1"
                              title="Not Added Yet"
                            >
                              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                            </span>
                          )}
                          {whatsappHref ? (
                            <a
                              href={whatsappHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-9 rounded-lg border border-green-300 bg-green-50 hover:bg-green-100 text-green-700 text-xs font-medium inline-flex items-center justify-center gap-1"
                              title="WhatsApp Message"
                              aria-label={`WhatsApp ${item.title}`}
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                              <span className="hidden 2xl:inline">WA</span>
                            </a>
                          ) : !hasPhone ? (
                            <span
                              aria-disabled="true"
                              className="h-9 rounded-lg border border-slate-100 bg-slate-50 text-slate-300 text-xs font-medium inline-flex items-center justify-center gap-1"
                              title="Not Added Yet"
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                            </span>
                          ) : null}
                          <button
                            type="button"
                            disabled={!hasPhone}
                            onClick={() =>
                              handleCopy(item.phone, `${t.copyPhoneToast}: ${item.phone}`)
                            }
                            className="h-9 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                            title={hasPhone ? t.copy : 'Not Added Yet'}
                            aria-label={`${t.copy} ${item.phone}`}
                          >
                            <Copy className="w-3.5 h-3.5 shrink-0" />
                            <span className={whatsappHref || !hasPhone ? 'hidden 2xl:inline' : ''}>
                              {t.copy}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setCustomMapUnit(null);
                              setMapUnitId(item.unit.id);
                            }}
                            className="h-9 rounded-lg border border-[#064E3B]/25 hover:bg-[#ECFDF5] text-[#064E3B] text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                            title={t.viewOnMap}
                            aria-label={`${t.viewOnMap} ${item.title}`}
                          >
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span className={whatsappHref || !hasPhone ? 'hidden 2xl:inline' : ''}>
                              Map
                            </span>
                          </button>
                        </div>
                      );
                    })()}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'admin' && adminMode && (
          <AdminPanel
            lang={lang}
            units={units}
            appointments={appointments}
            unitById={unitById}
            transfers={transfers}
            onAddUnit={handleAddUnit}
            onAddAppointment={handleAddAppointment}
            onAddBranch={handleAddBranch}
            onImportAppointments={handleImportAppointments}
            onOpenTransfer={(a) => setTransferAppt(a)}
            onResetDemo={() => setIsResetModalOpen(true)}
            onChangePin={() => setPinModalMode('change')}
            onLockAdmin={handleLockAdmin}
            hasMapsKey={Boolean(GOOGLE_MAPS_API_KEY)}
            quotaExceeded={quotaExceeded}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
          <span>{t.demoFooterNote}</span>
          <span>
            Border Guard Bangladesh · {new Date().getFullYear()}
          </span>
        </div>
      </footer>

      {/* Unit Details View Modal (Section A + Section B) */}
      <UnitDetailsModal
        unit={selectedDetailsUnit}
        unitById={unitById}
        appointments={
          selectedDetailsUnit
            ? appointmentsByUnit[selectedDetailsUnit.id] ?? []
            : []
        }
        branches={
          selectedDetailsUnit
            ? branchesByUnit[selectedDetailsUnit.id] ?? []
            : []
        }
        searchQuery={filters.search}
        lang={lang}
        favorites={favorites}
        adminMode={adminMode}
        hasMapsKey={Boolean(GOOGLE_MAPS_API_KEY)}
        quotaExceeded={quotaExceeded}
        onClose={() => setDetailsUnitId(null)}
        onToggleFavorite={handleToggleFavorite}
        onCopy={handleCopy}
        onViewMap={(unitId) => {
          setCustomMapUnit(null);
          setMapUnitId(unitId);
        }}
        onUpdateUnit={handleUpdateUnit}
        onSaveAppointment={handleSaveAppointment}
        onSaveBranch={handleSaveBranch}
        onTransferAppointment={(a) => setTransferAppt(a)}
        onDeleteAppointment={handleDeleteAppointment}
        onDeleteBranch={handleDeleteBranch}
      />

      {/* Google Maps Unit Location Modal */}
      <MapModal
        unit={selectedMapUnit}
        unitById={unitById}
        appointmentsInUnit={
          selectedMapUnit ? appointmentsByUnit[selectedMapUnit.id] ?? [] : []
        }
        lang={lang}
        hasMapsKey={Boolean(GOOGLE_MAPS_API_KEY)}
        quotaExceeded={quotaExceeded}
        onClose={() => {
          setMapUnitId(null);
          setCustomMapUnit(null);
        }}
        onCopy={handleCopy}
      />

      {/* Admin Reassign / Transfer Modal */}
      <TransferModal
        appointment={transferAppt}
        units={units}
        unitById={unitById}
        lang={lang}
        onClose={() => setTransferAppt(null)}
        onConfirm={handleConfirmTransfer}
      />

      {/* Add / Edit Emergency Control Room Modal */}
      <ControlRoomModal
        isOpen={isControlRoomModalOpen}
        editingRoom={editingControlRoom}
        units={units}
        onClose={() => {
          setIsControlRoomModalOpen(false);
          setEditingControlRoom(null);
        }}
        onSave={handleSaveControlRoom}
      />

      {/* Admin PIN Verification & Change PIN Modal */}
      <AdminPinModal
        mode={pinModalMode}
        currentPin={adminPin}
        onClose={() => setPinModalMode(null)}
        onVerified={handlePinVerified}
        onPinChanged={handlePinChanged}
      />

      {/* Restore Backup Confirmation Modal */}
      <RestoreConfirmModal
        backup={pendingRestore?.backup ?? null}
        fileName={pendingRestore?.fileName ?? ''}
        onClose={() => setPendingRestore(null)}
        onConfirm={handleConfirmRestore}
      />

      {/* Reset Directory Confirmation Modal */}
      <ResetConfirmModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onExportFirst={handleExportBackup}
        onConfirmReset={handleResetDemo}
      />

      <Toast message={toastMsg} />
    </div>
  );

  if (GOOGLE_MAPS_API_KEY) {
    return (
      <APIProvider
        apiKey={GOOGLE_MAPS_API_KEY}
        libraries={['marker', 'places']}
        language={lang}
        region="BD"
      >
        {appContent}
      </APIProvider>
    );
  }

  return appContent;
}
