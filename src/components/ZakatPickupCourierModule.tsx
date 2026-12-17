import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Truck,
  MapPin,
  Plus,
  Clock,
  CheckCircle2,
  Phone,
  Navigation,
  UserCheck,
  Receipt,
  Route,
  Search,
  Compass,
  PackageCheck,
  ShieldCheck,
  Crosshair,
} from 'lucide-react';
import {
  Campaign,
  VolunteerProfile,
  ZakatPickupDonationType,
  ZakatPickupRequest,
  ZakatPickupStatus,
} from '../types';
import { POSKO_CHECKPOINTS } from '../data/poskoAttendanceData';
import {
  COURIER_VEHICLES,
  PICKUP_TIME_SLOTS,
  PRESET_MUZAKKI_AREAS,
  createInitialPickupRequests,
  findNearestPosko,
} from '../data/zakatPickupData';
import { formatRupiah } from '../utils/formatters';

const STORAGE_KEY = 'islamicity_zakat_pickup_v1';

interface ZakatPickupCourierModuleProps {
  campaigns: Campaign[];
  profiles: VolunteerProfile[];
  currentVolunteer: VolunteerProfile;
  onCompletePickupTransaction?: (request: ZakatPickupRequest) => void;
  onNotifyAction?: (title: string, message: string) => void;
  onNavigateToZakatHub?: () => void;
}

const STATUS_META: Record<
  ZakatPickupStatus,
  { label: string; colorHex: string; badgeClass: string }
> = {
  menunggu_kurir: {
    label: 'Menunggu Kurir',
    colorHex: '#d97706',
    badgeClass:
      'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  kurir_ditugaskan: {
    label: 'Kurir Ditugaskan',
    colorHex: '#0284c7',
    badgeClass:
      'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800',
  },
  menuju_lokasi: {
    label: 'Kurir Menuju Lokasi',
    colorHex: '#2563eb',
    badgeClass:
      'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800',
  },
  tiba_verifikasi: {
    label: 'Tiba & Verifikasi Akad',
    colorHex: '#0d9488',
    badgeClass:
      'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800',
  },
  selesai_disetorkan: {
    label: 'Selesai & Tersinkron',
    colorHex: '#059669',
    badgeClass:
      'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  },
};

const DONATION_TYPE_LABELS: Record<ZakatPickupDonationType, string> = {
  zakat_maal: 'Zakat Maal',
  zakat_fitrah: 'Zakat Fitrah & Fidyah',
  infaq_sedekah: 'Infaq & Sedekah Pangan',
  wakaf: 'Wakaf Tunai / Produktif',
  donasi_darurat: 'Donasi Darurat Bencana',
};

function formatIsoToday(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const ZakatPickupCourierModule: React.FC<ZakatPickupCourierModuleProps> = ({
  campaigns,
  profiles,
  currentVolunteer,
  onCompletePickupTransaction,
  onNotifyAction,
  onNavigateToZakatHub,
}) => {
  const today = useMemo(() => new Date(), []);

  const [requests, setRequests] = useState<ZakatPickupRequest[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return createInitialPickupRequests(today);
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
    } catch {
      // Ignore storage errors
    }
  }, [requests]);

  const [selectedRequestId, setSelectedRequestId] = useState<string>(requests[0]?.id || '');
  const [rightPanelMode, setRightPanelMode] = useState<'detail' | 'schedule'>('detail');
  const [isPickingOnMap, setIsPickingOnMap] = useState<boolean>(false);
  const [showAllRoutePolylines, setShowAllRoutePolylines] = useState<boolean>(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | ZakatPickupStatus>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Courier Assignment Form inside Detail Inspector
  const [assignCourierId, setAssignCourierId] = useState<string>(currentVolunteer.id);
  const [assignVehicle, setAssignVehicle] = useState<string>(COURIER_VEHICLES[0]);

  // New Pickup Scheduling Form
  const [muzakkiName, setMuzakkiName] = useState<string>('');
  const [muzakkiPhone, setMuzakkiPhone] = useState<string>('');
  const [address, setAddress] = useState<string>('');
  const [district, setDistrict] = useState<string>('Kebayoran Baru, Jakarta Selatan');
  const [pickLat, setPickLat] = useState<number>(-6.2442);
  const [pickLng, setPickLng] = useState<number>(106.7985);
  const [pickupDateIso, setPickupDateIso] = useState<string>(formatIsoToday(today));
  const [timeSlot, setTimeSlot] = useState<string>(PICKUP_TIME_SLOTS[0]);
  const [donationType, setDonationType] = useState<ZakatPickupDonationType>('zakat_maal');
  const [estimatedAmount, setEstimatedAmount] = useState<number>(2500000);
  const [physicalItemsDesc, setPhysicalItemsDesc] = useState<string>('');
  const [campaignId, setCampaignId] = useState<string>(campaigns[4]?.id || campaigns[0]?.id || 'camp-5');
  const [notes, setNotes] = useState<string>('');

  // Leaflet refs
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layersGroupRef = useRef<L.LayerGroup | null>(null);
  const isPickingRef = useRef<boolean>(false);

  useEffect(() => {
    isPickingRef.current = isPickingOnMap;
  }, [isPickingOnMap]);

  const selectedRequest = useMemo(
    () => requests.find((r) => r.id === selectedRequestId) || requests[0] || null,
    [requests, selectedRequestId]
  );

  // KPIs
  const metrics = useMemo(() => {
    const activeCount = requests.filter((r) => r.status !== 'selesai_disetorkan').length;
    const completedCount = requests.filter((r) => r.status === 'selesai_disetorkan').length;
    const totalEstimated = requests.reduce((acc, r) => acc + r.estimatedAmount, 0);
    const activeCouriers = new Set(
      requests
        .filter(
          (r) =>
            r.assignedCourierName &&
            (r.status === 'kurir_ditugaskan' ||
              r.status === 'menuju_lokasi' ||
              r.status === 'tiba_verifikasi')
        )
        .map((r) => r.assignedCourierName)
    ).size;

    return {
      activeCount,
      completedCount,
      totalEstimated,
      activeCouriers,
    };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${r.bookingCode} ${r.muzakkiName} ${r.address} ${r.district} ${
          r.assignedCourierName || ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [requests, statusFilter, searchQuery]);

  // Initialize Leaflet Map safely
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    if ((container as unknown as { _leaflet_id?: number | null })._leaflet_id) {
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch {
          // ignore
        }
        mapInstanceRef.current = null;
      }
      (container as unknown as { _leaflet_id?: number | null })._leaflet_id = null;
    }

    const map = L.map(container, {
      center: [-6.245, 106.814],
      zoom: 12,
      minZoom: 5,
      maxZoom: 18,
      zoomControl: false,
      zoomAnimation: false,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap | Kurir Zakat Islamicity',
      maxZoom: 19,
    }).addTo(map);

    const layersGroup = L.layerGroup().addTo(map);
    layersGroupRef.current = layersGroup;
    mapInstanceRef.current = map;

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (!isPickingRef.current) return;
      const lat = Number(e.latlng.lat.toFixed(6));
      const lng = Number(e.latlng.lng.toFixed(6));
      setPickLat(lat);
      setPickLng(lng);
      setIsPickingOnMap(false);
    });

    const resizeTimer = window.setTimeout(() => {
      if (mapInstanceRef.current && (mapInstanceRef.current as unknown as { _mapPane?: HTMLElement })._mapPane) {
        try {
          mapInstanceRef.current.invalidateSize();
        } catch {
          // ignore
        }
      }
    }, 220);

    return () => {
      window.clearTimeout(resizeTimer);
      if (layersGroupRef.current) {
        try {
          layersGroupRef.current.clearLayers();
        } catch {
          // ignore
        }
        layersGroupRef.current = null;
      }
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch {
          // ignore
        }
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Re-render markers & courier route polylines safely
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layersGroupRef.current;
    if (!map || !group || !(map as unknown as { _mapPane?: HTMLElement })._mapPane) return;

    try {
      group.clearLayers();
    } catch {
      return;
    }

    // 1. Render Posko Hubs
    POSKO_CHECKPOINTS.forEach((posko) => {
      const poskoIcon = L.divIcon({
        className: 'custom-posko-hub-marker',
        html: `<div style="width:28px;height:28px;border-radius:8px;background:#064e3b;border:2px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;color:#fde68a;font-size:12px;font-weight:800;">P</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([posko.lat, posko.lng], { icon: poskoIcon });
      marker.bindPopup(
        `<div style="font-family:sans-serif;font-size:12px;">
          <strong>${posko.name}</strong><br/>
          <span style="color:#047857;">Hub Kurir (${posko.code})</span><br/>
          Koordinator: ${posko.coordinatorName}
        </div>`
      );
      marker.addTo(group);
    });

    // 2. Render Route Polylines from Posko Hub to Muzakki Addresses
    if (showAllRoutePolylines) {
      requests.forEach((req) => {
        const origin = POSKO_CHECKPOINTS.find((p) => p.id === req.poskoOriginId);
        if (!origin) return;
        const isSelected = selectedRequest?.id === req.id;
        const meta = STATUS_META[req.status];

        L.polyline(
          [
            [origin.lat, origin.lng],
            [req.lat, req.lng],
          ],
          {
            color: isSelected ? '#059669' : meta.colorHex,
            weight: isSelected ? 4 : 2,
            opacity: isSelected ? 0.95 : 0.45,
            dashArray: req.status === 'selesai_disetorkan' ? undefined : '6, 6',
          }
        ).addTo(group);
      });
    }

    // 3. Render Muzakki Pickup Markers
    requests.forEach((req) => {
      const meta = STATUS_META[req.status];
      const isSelected = selectedRequest?.id === req.id;
      const size = isSelected ? 34 : 26;

      const icon = L.divIcon({
        className: 'custom-muzakki-pickup-marker',
        html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${meta.colorHex};border:${
          isSelected ? '3px solid #fef3c7' : '2px solid #ffffff'
        };box-shadow:0 3px 10px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:11px;font-weight:800;">Z</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([req.lat, req.lng], { icon });
      marker.on('click', () => {
        setSelectedRequestId(req.id);
        setRightPanelMode('detail');
      });
      marker.bindTooltip(
        `${req.muzakkiName} · ${formatRupiah(req.estimatedAmount)} (${meta.label})`,
        { direction: 'top', offset: [0, -10] }
      );
      marker.addTo(group);
    });

    // 4. Render Temporary New-Pickup Pin when Scheduling Tab Active
    if (rightPanelMode === 'schedule') {
      const pickIcon = L.divIcon({
        className: 'custom-draft-pin',
        html: `<div style="width:30px;height:30px;border-radius:9999px;background:#f59e0b;border:3px solid #1c1917;box-shadow:0 3px 10px rgba(0,0,0,0.4);display:flex;align-items:center;justify-content:center;color:#1c1917;font-size:12px;font-weight:900;">+</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });
      L.marker([pickLat, pickLng], { icon: pickIcon })
        .bindTooltip('Titik Jemput Baru', { direction: 'top' })
        .addTo(group);
    }
  }, [requests, selectedRequest?.id, showAllRoutePolylines, rightPanelMode, pickLat, pickLng]);

  const handleFocusMap = (lat: number, lng: number, zoom = 13) => {
    const map = mapInstanceRef.current;
    if (!map || !(map as unknown as { _mapPane?: HTMLElement })._mapPane) return;
    try {
      map.setView([lat, lng], zoom, { animate: false });
    } catch {
      // ignore
    }
  };

  const handleAssignCourier = (reqId: string) => {
    const courier = profiles.find((p) => p.id === assignCourierId) || currentVolunteer;
    setRequests((prev) =>
      prev.map((r) =>
        r.id === reqId
          ? {
              ...r,
              assignedCourierId: courier.id,
              assignedCourierName: courier.name,
              courierVehicle: assignVehicle,
              status: 'kurir_ditugaskan',
            }
          : r
      )
    );
    onNotifyAction?.(
      'Kurir Jemput Zakat Ditugaskan',
      `${courier.name} (${assignVehicle}) ditugaskan untuk menjemput amanah zakat.`
    );
  };

  const handleAdvanceStatus = (req: ZakatPickupRequest, nextStatus: ZakatPickupStatus) => {
    if (nextStatus === 'selesai_disetorkan') {
      const generatedReceipt = req.receiptNumber || `ZKT-${req.bookingCode}`;
      const updatedReq: ZakatPickupRequest = {
        ...req,
        status: 'selesai_disetorkan',
        receiptNumber: generatedReceipt,
        assignedCourierId: req.assignedCourierId || currentVolunteer.id,
        assignedCourierName: req.assignedCourierName || currentVolunteer.name,
        courierVehicle: req.courierVehicle || assignVehicle,
      };
      setRequests((prev) => prev.map((r) => (r.id === req.id ? updatedReq : r)));
      onCompletePickupTransaction?.(updatedReq);
      return;
    }

    setRequests((prev) =>
      prev.map((r) => (r.id === req.id ? { ...r, status: nextStatus } : r))
    );
    onNotifyAction?.(
      `Status Kurir: ${STATUS_META[nextStatus].label}`,
      `Permintaan ${req.bookingCode} (${req.muzakkiName}) diperbarui ke tahap "${STATUS_META[nextStatus].label}".`
    );
  };

  const handleDetectMyLocationForPickup = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setPickLat(lat);
        setPickLng(lng);
        handleFocusMap(lat, lng, 14);
      },
      () => {
        // Fallback silently if denied
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handleSubmitNewPickup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!muzakkiName.trim() || !address.trim()) return;

    const { posko, distanceKm } = findNearestPosko(pickLat, pickLng);
    const chosenCamp = campaigns.find((c) => c.id === campaignId) || campaigns[0];
    const bookingCode = `JZP-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const newReq: ZakatPickupRequest = {
      id: `pkp-${Date.now()}`,
      bookingCode,
      muzakkiName: muzakkiName.trim(),
      muzakkiPhone: muzakkiPhone.trim() || '0812-0000-0000',
      address: address.trim(),
      district: district.trim() || 'Wilayah Operasional Posko',
      lat: pickLat,
      lng: pickLng,
      pickupDateIso,
      timeSlot,
      donationType,
      donationTypeLabel: DONATION_TYPE_LABELS[donationType],
      estimatedAmount: Math.max(50000, estimatedAmount),
      physicalItemsDesc: physicalItemsDesc.trim() || undefined,
      campaignId: chosenCamp.id,
      campaignTitle: chosenCamp.title,
      poskoOriginId: posko.id,
      poskoOriginName: posko.name,
      distanceFromPoskoKm: distanceKm,
      status: 'menunggu_kurir',
      notes: notes.trim() || undefined,
      createdAt: 'Baru saja',
    };

    setRequests((prev) => [newReq, ...prev]);
    setSelectedRequestId(newReq.id);
    setRightPanelMode('detail');
    setMuzakkiName('');
    setMuzakkiPhone('');
    setAddress('');
    setPhysicalItemsDesc('');
    setNotes('');
    handleFocusMap(newReq.lat, newReq.lng, 13);

    onNotifyAction?.(
      `Jadwal Jemput Zakat Terbuat (${bookingCode})`,
      `Titik jemput ${newReq.muzakkiName} (${distanceKm} km dari ${posko.code}) telah ditambahkan ke peta kurir.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-br from-stone-900 via-emerald-950 to-stone-900 text-white rounded-2xl border border-emerald-800/50 p-6 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300 bg-emerald-900/70 border border-emerald-700/60 px-3 py-1 rounded-full">
              <Truck className="w-3.5 h-3.5 text-amber-300" />
              <span>Layanan Jemput Amanah · Rute Peta Interaktif Door-to-Door</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Penjadwalan Kurir Jemput Zakat Door-to-Door
            </h1>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              Kelola permintaan penjemputan zakat, infaq, wakaf, maupun sembako dari kediaman muzakki secara langsung di peta rute posko hingga akad dan penerbitan resi digital.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onNavigateToZakatHub && (
              <button
                type="button"
                onClick={onNavigateToZakatHub}
                className="px-4 py-2.5 rounded-xl bg-stone-800/90 hover:bg-stone-700 text-stone-100 border border-stone-700 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Hub Zakat Online</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setRightPanelMode('schedule');
                setIsPickingOnMap(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 text-xs font-extrabold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Jadwalkan Jemput Baru</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-medium">
            <span>Antrean Jemput Aktif</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-stone-900 dark:text-stone-100 tabular-nums">
            {metrics.activeCount} Lokasi
          </div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
            Terjadwal & dalam proses penjemputan
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-medium">
            <span>Estimasi Zakat Terjadwal</span>
            <Receipt className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums truncate">
            {formatRupiah(metrics.totalEstimated)}
          </div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
            Akumulasi seluruh titik jemput
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-medium">
            <span>Kurir Amanah Bertugas</span>
            <Truck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-stone-900 dark:text-stone-100 tabular-nums">
            {metrics.activeCouriers} Kurir
          </div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
            Armada motor & mobil box posko
          </div>
        </div>

        <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 font-medium">
            <span>Penjemputan Tuntas</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-stone-900 dark:text-stone-100 tabular-nums">
            {metrics.completedCount} Resi
          </div>
          <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400">
            Otomatis masuk ledger donasi & XP
          </div>
        </div>
      </div>

      {/* Main Split Map + Detail/Scheduling Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Leaflet Map (7/12) */}
        <div className="lg:col-span-7 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-stone-900 dark:text-stone-100">
              <Compass className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Peta Rute Kurir Jemput Zakat</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => handleFocusMap(-6.245, 106.814, 12)}
                className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 font-semibold transition-colors cursor-pointer"
              >
                Pusatkan Jakarta
              </button>
              <button
                type="button"
                onClick={() => setShowAllRoutePolylines((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer flex items-center gap-1 ${
                  showAllRoutePolylines
                    ? 'bg-emerald-700 text-white'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300'
                }`}
              >
                <Route className="w-3 h-3" />
                <span>Garis Rute Posko</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRightPanelMode('schedule');
                  setIsPickingOnMap((v) => !v);
                }}
                className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer flex items-center gap-1 ${
                  isPickingOnMap
                    ? 'bg-amber-400 text-stone-950'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700'
                }`}
              >
                <Crosshair className="w-3 h-3" />
                <span>{isPickingOnMap ? 'Klik Peta Sekarang...' : 'Pilih Titik di Peta'}</span>
              </button>
            </div>
          </div>

          {isPickingOnMap && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs text-amber-900 dark:text-amber-200 font-medium">
              Mode Pilih Titik Aktif: Klik langsung lokasi rumah/kantor muzakki pada peta di bawah untuk mengisi koordinat otomatis.
            </div>
          )}

          <div
            ref={mapContainerRef}
            className={`w-full h-[410px] rounded-xl overflow-hidden border border-stone-200 dark:border-stone-800 z-0 ${
              isPickingOnMap ? 'cursor-crosshair' : ''
            }`}
          />

          {/* Clean Map Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px] text-stone-600 dark:text-stone-400">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-900 inline-block" /> Hub Posko (P)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-amber-600 inline-block" /> Menunggu Kurir
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-blue-600 inline-block" /> Dalam Rute
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-emerald-600 inline-block" /> Selesai Disetorkan
              </span>
            </div>
            <span className="tabular-nums font-medium">
              {requests.length} titik jemput terpetakan
            </span>
          </div>
        </div>

        {/* Right: Detail Inspector OR New Pickup Scheduler (5/12) */}
        <div className="lg:col-span-5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex items-center bg-stone-100 dark:bg-stone-800 p-1 rounded-xl border border-stone-200 dark:border-stone-700 text-xs">
            <button
              type="button"
              onClick={() => {
                setRightPanelMode('detail');
                setIsPickingOnMap(false);
              }}
              className={`flex-1 py-2 rounded-lg font-bold transition-colors cursor-pointer ${
                rightPanelMode === 'detail'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-2xs'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              Detail & Tugas Kurir
            </button>
            <button
              type="button"
              onClick={() => setRightPanelMode('schedule')}
              className={`flex-1 py-2 rounded-lg font-bold transition-colors cursor-pointer ${
                rightPanelMode === 'schedule'
                  ? 'bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 shadow-2xs'
                  : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              + Jadwalkan Jemput Baru
            </button>
          </div>

          {rightPanelMode === 'detail' && selectedRequest ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-stone-100 dark:border-stone-800 pb-3">
                <div>
                  <div className="text-[11px] font-bold text-stone-500 dark:text-stone-400 tabular-nums">
                    {selectedRequest.bookingCode} · {selectedRequest.pickupDateIso}
                  </div>
                  <h2 className="text-base font-extrabold text-stone-900 dark:text-stone-100 mt-0.5">
                    {selectedRequest.muzakkiName}
                  </h2>
                </div>
                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${
                    STATUS_META[selectedRequest.status].badgeClass
                  }`}
                >
                  {STATUS_META[selectedRequest.status].label}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-start gap-2 text-stone-700 dark:text-stone-300">
                  <MapPin className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">{selectedRequest.address}</div>
                    <div className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                      {selectedRequest.district} · Jarak {selectedRequest.distanceFromPoskoKm} km dari{' '}
                      {selectedRequest.poskoOriginName}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-[11px] text-stone-600 dark:text-stone-300 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    {selectedRequest.muzakkiPhone}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    {selectedRequest.timeSlot}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-800 p-3.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-stone-600 dark:text-stone-300">
                    {selectedRequest.donationTypeLabel}
                  </span>
                  <span className="font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {formatRupiah(selectedRequest.estimatedAmount)}
                  </span>
                </div>
                <div className="text-[11px] text-stone-500 dark:text-stone-400">
                  Program Tujuan: <strong className="text-stone-800 dark:text-stone-200">{selectedRequest.campaignTitle}</strong>
                </div>
                {selectedRequest.physicalItemsDesc && (
                  <div className="text-[11px] text-stone-600 dark:text-stone-300">
                    Titipan Fisik: {selectedRequest.physicalItemsDesc}
                  </div>
                )}
                {selectedRequest.notes && (
                  <div className="text-[11px] text-stone-500 dark:text-stone-400 italic pt-0.5">
                    “{selectedRequest.notes}”
                  </div>
                )}
              </div>

              {/* Courier Assignment & Progression Controls */}
              {selectedRequest.status === 'menunggu_kurir' && (
                <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-3.5 space-y-3">
                  <div className="text-xs font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Tugaskan Relawan Kurir Zakat</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    <select
                      value={assignCourierId}
                      onChange={(e) => setAssignCourierId(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100"
                    >
                      {profiles.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.city})
                        </option>
                      ))}
                    </select>
                    <select
                      value={assignVehicle}
                      onChange={(e) => setAssignVehicle(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100"
                    >
                      {COURIER_VEHICLES.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAssignCourier(selectedRequest.id)}
                    className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Tugaskan Kurir Sekarang
                  </button>
                </div>
              )}

              {selectedRequest.assignedCourierName && (
                <div className="text-xs bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-emerald-900 dark:text-emerald-200">
                      Kurir: {selectedRequest.assignedCourierName}
                    </div>
                    <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      Armada: {selectedRequest.courierVehicle || 'Motor Amanah Posko'}
                    </div>
                  </div>
                  {selectedRequest.receiptNumber && (
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white dark:bg-stone-900 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {selectedRequest.receiptNumber}
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {selectedRequest.status === 'kurir_ditugaskan' && (
                  <button
                    type="button"
                    onClick={() => handleAdvanceStatus(selectedRequest, 'menuju_lokasi')}
                    className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Berangkat Menuju Muzakki
                  </button>
                )}
                {selectedRequest.status === 'menuju_lokasi' && (
                  <button
                    type="button"
                    onClick={() => handleAdvanceStatus(selectedRequest, 'tiba_verifikasi')}
                    className="flex-1 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Tiba & Verifikasi Akad
                  </button>
                )}
                {(selectedRequest.status === 'tiba_verifikasi' ||
                  selectedRequest.status === 'menuju_lokasi') && (
                  <button
                    type="button"
                    onClick={() => handleAdvanceStatus(selectedRequest, 'selesai_disetorkan')}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <PackageCheck className="w-4 h-4" />
                    <span>Selesai & Terbitkan Resi Zakat</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleFocusMap(selectedRequest.lat, selectedRequest.lng, 14)}
                  className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Fokus Peta</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitNewPickup} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={muzakkiName}
                  onChange={(e) => setMuzakkiName(e.target.value)}
                  placeholder="Nama Lengkap Muzakki *"
                  className="px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  value={muzakkiPhone}
                  onChange={(e) => setMuzakkiPhone(e.target.value)}
                  placeholder="No. WhatsApp / HP"
                  className="px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Alamat Jalan / Patokan Rumah *"
                className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={district}
                  onChange={(e) => {
                    const preset = PRESET_MUZAKKI_AREAS.find((a) => a.label === e.target.value);
                    setDistrict(e.target.value);
                    if (preset) {
                      setPickLat(preset.lat);
                      setPickLng(preset.lng);
                      handleFocusMap(preset.lat, preset.lng, 13);
                    }
                  }}
                  className="px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100"
                >
                  {PRESET_MUZAKKI_AREAS.map((area) => (
                    <option key={area.label} value={area.label}>
                      {area.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleDetectMyLocationForPickup}
                  className="px-3 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Crosshair className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Gunakan GPS Saya</span>
                </button>
              </div>

              <div className="rounded-lg bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-800 px-3 py-2 text-[11px] text-stone-600 dark:text-stone-300 flex items-center justify-between tabular-nums">
                <span>
                  Koordinat: {pickLat.toFixed(4)}, {pickLng.toFixed(4)}
                </span>
                <button
                  type="button"
                  onClick={() => setIsPickingOnMap(true)}
                  className="text-emerald-700 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
                >
                  Ubah di Peta
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="date"
                  value={pickupDateIso}
                  onChange={(e) => setPickupDateIso(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 tabular-nums"
                />
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100"
                >
                  {PICKUP_TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={donationType}
                  onChange={(e) => setDonationType(e.target.value as ZakatPickupDonationType)}
                  className="px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100"
                >
                  {(Object.keys(DONATION_TYPE_LABELS) as ZakatPickupDonationType[]).map((key) => (
                    <option key={key} value={key}>
                      {DONATION_TYPE_LABELS[key]}
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  min={50000}
                  step={50000}
                  value={estimatedAmount}
                  onChange={(e) => setEstimatedAmount(Number(e.target.value))}
                  placeholder="Estimasi Nominal (Rp)"
                  className="px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100 tabular-nums"
                />
              </div>

              <select
                value={campaignId}
                onChange={(e) => setCampaignId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={physicalItemsDesc}
                onChange={(e) => setPhysicalItemsDesc(e.target.value)}
                placeholder="Titipan fisik (opsional, misal: Beras 25 kg / Sembako)"
                className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100"
              />

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan untuk kurir (opsional)"
                className="w-full px-3 py-2 rounded-lg bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-900 dark:text-stone-100"
              />

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                Simpan Jadwal & Pin ke Peta Kurir
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Bottom: Queue & Courier Route Schedule List */}
      <div className="bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
              Antrean & Jadwal Rute Penjemputan Muzakki
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Klik titik jemput manapun untuk menyorot rute pada peta dan memproses penugasan kurir.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari muzakki, kode, kurir..."
                className="pl-8 pr-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ZakatPickupStatus)}
              className="px-3 py-2 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-xs text-stone-900 dark:text-stone-100"
            >
              <option value="all">Semua Status</option>
              <option value="menunggu_kurir">Menunggu Kurir</option>
              <option value="kurir_ditugaskan">Kurir Ditugaskan</option>
              <option value="menuju_lokasi">Kurir Menuju Lokasi</option>
              <option value="tiba_verifikasi">Tiba & Verifikasi Akad</option>
              <option value="selesai_disetorkan">Selesai & Tersinkron</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredRequests.map((req) => {
            const meta = STATUS_META[req.status];
            const isSelected = selectedRequest?.id === req.id;
            return (
              <div
                key={req.id}
                onClick={() => {
                  setSelectedRequestId(req.id);
                  setRightPanelMode('detail');
                  handleFocusMap(req.lat, req.lng, 13);
                }}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between space-y-2.5 ${
                  isSelected
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-600 dark:border-emerald-500'
                    : 'bg-stone-50/60 dark:bg-stone-800/40 border-stone-200 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                      <span className="font-bold text-stone-700 dark:text-stone-300">
                        {req.bookingCode}
                      </span>
                      <span>· {req.distanceFromPoskoKm} km</span>
                    </div>
                    <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 mt-0.5">
                      {req.muzakkiName}
                    </h3>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${meta.badgeClass}`}>
                    {meta.label}
                  </span>
                </div>

                <div className="text-xs text-stone-600 dark:text-stone-300">
                  {req.address} ({req.district})
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-200/70 dark:border-stone-700/70 text-xs tabular-nums">
                  <span className="font-extrabold text-emerald-700 dark:text-emerald-400">
                    {formatRupiah(req.estimatedAmount)} · {req.donationTypeLabel}
                  </span>
                  <span className="text-[11px] text-stone-500 dark:text-stone-400">
                    {req.assignedCourierName ? `Kurir: ${req.assignedCourierName}` : req.timeSlot}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
