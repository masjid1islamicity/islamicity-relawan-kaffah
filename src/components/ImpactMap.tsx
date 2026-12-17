import React, { useState, useEffect, useRef, useMemo } from 'react';
import L from 'leaflet';
import { 
  Compass, 
  Search, 
  RotateCcw, 
  Maximize2, 
  Minimize2, 
  CheckCircle2, 
  AlertCircle, 
  ExternalLink, 
  HeartHandshake, 
  ShieldCheck, 
  Clock, 
  Hash, 
  Camera, 
  ThumbsUp, 
  ChevronRight, 
  Navigation,
  MapPin,
  Layers,
  Sparkles
} from 'lucide-react';
import { Campaign, ImpactMilestone, CampaignCategory } from '../types';
import { formatRupiah, formatNumber } from '../utils/formatters';
import { INITIAL_MILESTONES, INITIAL_CAMPAIGNS } from '../data/initialData';

interface ImpactMapProps {
  milestones?: ImpactMilestone[];
  campaigns?: Campaign[];
  selectedMilestoneId?: string | null;
  onSelectMilestone?: (milestone: ImpactMilestone) => void;
  onVoteMilestone?: (milestoneId: string, isUpvote: boolean) => void;
  onOpenDonateModal?: (campaign: Campaign) => void;
  className?: string;
  initialSelectedId?: string;
}

type MapTileStyle = 'standard' | 'humanitarian' | 'satellite' | 'dark';

interface RegionView {
  name: string;
  island: 'all' | 'Sumatera' | 'Jawa' | 'Bali-Nusa' | 'Kalimantan' | 'Sulawesi' | 'Maluku-Papua';
  center: [number, number];
  zoom: number;
}

const REGION_PRESETS: RegionView[] = [
  { name: 'Seluruh Nusantara', island: 'all', center: [-2.5, 118.0], zoom: 5 },
  { name: 'Sumatera', island: 'Sumatera', center: [-0.9, 101.5], zoom: 6 },
  { name: 'Jawa & Banten', island: 'Jawa', center: [-7.3, 109.5], zoom: 7 },
  { name: 'Bali & Nusa Tenggara', island: 'Bali-Nusa', center: [-8.5, 116.8], zoom: 7 },
  { name: 'Kalimantan', island: 'Kalimantan', center: [-1.5, 114.5], zoom: 6 },
  { name: 'Sulawesi', island: 'Sulawesi', center: [-2.5, 120.5], zoom: 6 },
  { name: 'Maluku & Papua', island: 'Maluku-Papua', center: [-2.8, 133.5], zoom: 6 }
];

// Helper to parse GPS coordinates safely
export function parseGpsCoords(coordsStr: string): [number, number] | null {
  if (!coordsStr) return null;
  const parts = coordsStr.split(',').map(s => parseFloat(s.trim()));
  if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
    return [parts[0], parts[1]];
  }
  return null;
}

// Determine island/region from coordinates or location text
function getRegionFromLocation(location: string = '', coords?: [number, number] | null): RegionView['island'] {
  const loc = (location || '').toLowerCase();
  if (loc.includes('sumbar') || loc.includes('sumatera') || loc.includes('padang') || loc.includes('pesisir') || loc.includes('aceh') || loc.includes('medan')) {
    return 'Sumatera';
  }
  if (loc.includes('jawa') || loc.includes('gunungkidul') || loc.includes('solo') || loc.includes('surakarta') || loc.includes('cianjur') || loc.includes('jakarta') || loc.includes('bandung') || loc.includes('jogja')) {
    return 'Jawa';
  }
  if (loc.includes('lombok') || loc.includes('bali') || loc.includes('nusa') || loc.includes('ntb') || loc.includes('ntt')) {
    return 'Bali-Nusa';
  }
  if (loc.includes('kalimantan') || loc.includes('samarinda') || loc.includes('balikpapan') || loc.includes('banjarmasin')) {
    return 'Kalimantan';
  }
  if (loc.includes('sulawesi') || loc.includes('makassar') || loc.includes('palu') || loc.includes('manado')) {
    return 'Sulawesi';
  }
  if (loc.includes('papua') || loc.includes('maluku') || loc.includes('ambon') || loc.includes('jayapura')) {
    return 'Maluku-Papua';
  }
  // Coords fallback
  const [lat, lng] = coords && coords.length >= 2 ? coords : [-6.2088, 106.8456];
  if (lng < 106 && lat > -6) return 'Sumatera';
  if (lng >= 105 && lng <= 115 && lat < -5.5) return 'Jawa';
  if (lng > 115 && lng <= 125 && lat < -7) return 'Bali-Nusa';
  if (lng >= 108 && lng <= 119 && lat >= -5 && lat <= 4.5) return 'Kalimantan';
  if (lng > 119 && lng <= 126 && lat >= -6 && lat <= 2.5) return 'Sulawesi';
  return 'Jawa';
}

export const ImpactMap: React.FC<ImpactMapProps> = ({
  milestones = INITIAL_MILESTONES,
  campaigns = INITIAL_CAMPAIGNS,
  selectedMilestoneId,
  onSelectMilestone,
  onVoteMilestone,
  onOpenDonateModal,
  className = '',
  initialSelectedId
}) => {
  const safeMilestones = (milestones && milestones.length > 0) ? milestones : INITIAL_MILESTONES;
  const safeCampaigns = (campaigns && campaigns.length > 0) ? campaigns : INITIAL_CAMPAIGNS;

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersGroupRef = useRef<L.LayerGroup | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  // Component States
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(
    selectedMilestoneId || initialSelectedId || safeMilestones[0]?.id || null
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStage, setSelectedStage] = useState<string>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [tileStyle, setTileStyle] = useState<MapTileStyle>('standard');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [activeTabSide, setActiveTabSide] = useState<'list' | 'detail'>('list');
  const [votedMap, setVotedMap] = useState<Record<string, boolean>>({});

  // Sync external selectedMilestoneId
  useEffect(() => {
    if (selectedMilestoneId) {
      setInternalSelectedId(selectedMilestoneId);
      setActiveTabSide('detail');
    }
  }, [selectedMilestoneId]);

  // Enrich milestones with campaign data and parsed coordinates
  const enrichedMilestones = useMemo(() => {
    return safeMilestones.map(m => {
      const camp = safeCampaigns.find(c => c.id === m.campaignId) || {
        id: m.campaignId,
        title: m.campaignTitle,
        category: 'zakat' as CampaignCategory,
        categoryLabel: 'Zakat & Sosial'
      };
      const parsed = parseGpsCoords(m.gpsCoords) || [-6.2088, 106.8456];
      const island = getRegionFromLocation(m.location, parsed);

      return {
        ...m,
        category: camp.category,
        categoryLabel: camp.categoryLabel,
        coordinates: parsed,
        island
      };
    });
  }, [milestones, campaigns]);

  // Filtered milestones
  const filteredMilestones = useMemo(() => {
    return enrichedMilestones.filter(m => {
      const matchCat = selectedCategory === 'all' || m.category === selectedCategory;
      const matchStage = selectedStage === 'all' || m.stage === selectedStage;
      const matchRegion = selectedRegion === 'all' || m.island === selectedRegion;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch = 
        !q || 
        m.title.toLowerCase().includes(q) ||
        m.location.toLowerCase().includes(q) ||
        m.campaignTitle.toLowerCase().includes(q) ||
        m.receiptNumber.toLowerCase().includes(q);

      return matchCat && matchStage && matchRegion && matchSearch;
    });
  }, [enrichedMilestones, selectedCategory, selectedStage, selectedRegion, searchQuery]);

  // Current selected milestone object
  const currentSelectedMilestone = useMemo(() => {
    return enrichedMilestones.find(m => m.id === internalSelectedId) || enrichedMilestones[0] || null;
  }, [enrichedMilestones, internalSelectedId]);

  // Aggregated Impact Metrics
  const totalBeneficiaries = useMemo(() => {
    return enrichedMilestones.reduce((acc, m) => acc + (m.beneficiariesCount || 0), 0);
  }, [enrichedMilestones]);

  const totalFundsSpent = useMemo(() => {
    return enrichedMilestones.reduce((acc, m) => acc + (m.spentAmount || 0), 0);
  }, [enrichedMilestones]);

  const mappedLocationsCount = enrichedMilestones.length;

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Check if container already has a map attached (e.g. React StrictMode)
    if ((mapContainerRef.current as any)._leaflet_id) {
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch {
          // ignore
        }
        mapInstanceRef.current = null;
      }
      (mapContainerRef.current as any)._leaflet_id = null;
    }

    const map = L.map(mapContainerRef.current, {
      center: [-2.5, 118.0],
      zoom: 5,
      minZoom: 4,
      maxZoom: 18,
      zoomControl: false
    });

    // Zoom control in top-right
    L.control.zoom({ position: 'topright' }).addTo(map);

    // Initial OSM Tile Layer
    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> | Islamicity GIS',
      maxZoom: 19
    }).addTo(map);

    tileLayerRef.current = tileLayer;

    // Layer Group for dynamic milestone markers
    const markersGroup = L.layerGroup().addTo(map);
    markersGroupRef.current = markersGroup;
    mapInstanceRef.current = map;

    const timer = setTimeout(() => {
      if (mapInstanceRef.current && (mapInstanceRef.current as any)._mapPane) {
        try {
          mapInstanceRef.current.invalidateSize();
        } catch {
          // ignore
        }
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      if (markersGroupRef.current) {
        try {
          markersGroupRef.current.clearLayers();
        } catch {
          // ignore
        }
        markersGroupRef.current = null;
      }
      if (tileLayerRef.current) {
        try {
          tileLayerRef.current.remove();
        } catch {
          // ignore
        }
        tileLayerRef.current = null;
      }
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch {
          // ignore
        }
        mapInstanceRef.current = null;
      }
      if (mapContainerRef.current) {
        (mapContainerRef.current as any)._leaflet_id = null;
      }
    };
  }, []);

  // Invalidate size on fullscreen toggle
  useEffect(() => {
    const timer = setTimeout(() => {
      if (mapInstanceRef.current && (mapInstanceRef.current as any)._mapPane) {
        try {
          mapInstanceRef.current.invalidateSize();
        } catch {
          // ignore
        }
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [isFullscreen]);

  // Update Tile Layer when tileStyle changes
  useEffect(() => {
    if (!mapInstanceRef.current || !(mapInstanceRef.current as any)._mapPane) return;

    if (tileLayerRef.current) {
      try {
        tileLayerRef.current.remove();
      } catch {
        // ignore
      }
      tileLayerRef.current = null;
    }

    let url = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    let attribution = '&copy; OpenStreetMap kontributor | Islamicity GIS';

    if (tileStyle === 'humanitarian') {
      url = 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png';
      attribution = '&copy; OpenStreetMap kontributor, Humanitarian OpenStreetMap Team';
    } else if (tileStyle === 'satellite') {
      url = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
      attribution = 'Tiles &copy; Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, IGN, and the GIS User Community';
    } else if (tileStyle === 'dark') {
      url = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
      attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, &copy; <a href="https://carto.com/attributions">CARTO</a>';
    }

    try {
      const newLayer = L.tileLayer(url, {
        attribution,
        maxZoom: 18
      }).addTo(mapInstanceRef.current);

      tileLayerRef.current = newLayer;
    } catch {
      // ignore
    }
  }, [tileStyle]);

  // Color helper by Category
  const getCategoryTheme = (category: CampaignCategory, stage: string) => {
    switch (category) {
      case 'bencana':
        return {
          bg: '#dc2626',
          border: '#991b1b',
          glow: 'rgba(220, 38, 38, 0.45)',
          symbol: '🚨',
          name: 'Tanggap Bencana'
        };
      case 'wakaf':
        return {
          bg: '#0284c7',
          border: '#0369a1',
          glow: 'rgba(2, 132, 199, 0.45)',
          symbol: '💧',
          name: 'Wakaf Air'
        };
      case 'pendidikan':
        return {
          bg: '#d97706',
          border: '#b45309',
          glow: 'rgba(217, 119, 6, 0.45)',
          symbol: '📖',
          name: 'Pendidikan'
        };
      case 'kesehatan':
        return {
          bg: '#e11d48',
          border: '#be123c',
          glow: 'rgba(225, 29, 72, 0.45)',
          symbol: '🚑',
          name: 'Kesehatan'
        };
      case 'pangan':
        return {
          bg: '#059669',
          border: '#047857',
          glow: 'rgba(5, 150, 105, 0.45)',
          symbol: '🍱',
          name: "Jum'at Barokah & Pangan"
        };
      case 'zakat':
      default:
        return {
          bg: '#0d9488',
          border: '#0f766e',
          glow: 'rgba(13, 148, 136, 0.45)',
          symbol: '🌾',
          name: 'Zakat Produktif'
        };
    }
  };

  // Render & Update Markers on Map
  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersGroup = markersGroupRef.current;
    if (!map || !markersGroup) return;

    markersGroup.clearLayers();

    filteredMilestones.forEach(m => {
      const theme = getCategoryTheme(m.category, m.stage);
      const isSelected = internalSelectedId === m.id;
      const isOngoing = m.stage === 'penyaluran';

      // Custom HTML Marker using L.divIcon
      const markerHtml = `
        <div class="relative flex items-center justify-center cursor-pointer select-none transition-transform duration-200 ${isSelected ? 'scale-125 z-50' : 'hover:scale-115'}">
          ${isOngoing ? `
            <span class="absolute w-8 h-8 rounded-full animate-ping opacity-60 pointer-events-none" style="background-color: ${theme.bg};"></span>
          ` : ''}
          <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-lg border-2 transition-all" 
               style="background-color: ${theme.bg}; border-color: ${isSelected ? '#fef08a' : '#ffffff'}; box-shadow: 0 4px 12px ${theme.glow};">
            <span>${theme.symbol}</span>
          </div>
          ${isSelected ? `
            <div class="absolute -bottom-1.5 w-2.5 h-2.5 rotate-45 border-r-2 border-b-2" style="background-color: ${theme.bg}; border-color: #fef08a;"></div>
          ` : ''}
        </div>
      `;

      const customIcon = L.divIcon({
        html: markerHtml,
        className: 'custom-map-icon',
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        popupAnchor: [0, -18]
      });

      const marker = L.marker(m.coordinates, { icon: customIcon });

      // Rich interactive popup
      const popupHtml = `
        <div style="font-family: inherit; font-size: 12px; line-height: 1.4; max-width: 250px; color: #1c1917;">
          <div style="font-weight: 800; font-size: 13px; color: #064e3b; margin-bottom: 2px;">${m.title}</div>
          <div style="font-size: 10px; color: #78716c; margin-bottom: 6px;">📍 ${m.location}</div>
          <div style="display: flex; gap: 4px; margin-bottom: 6px; flex-wrap: wrap;">
            <span style="background: #ecfdf5; color: #065f46; font-weight: 700; font-size: 9px; padding: 2px 6px; border-radius: 4px; border: 1px solid #a7f3d0;">
              ${m.categoryLabel}
            </span>
            <span style="background: #f5f5f4; color: #44403c; font-size: 9px; padding: 2px 6px; border-radius: 4px; text-transform: uppercase; font-weight: 600;">
              Tahap: ${m.stage}
            </span>
          </div>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px; margin-bottom: 6px; font-size: 10px;">
            <div>👥 <strong>${formatNumber(m.beneficiariesCount)}</strong> Mustahik Terbantu</div>
            <div>💰 <strong>${formatRupiah(m.spentAmount)}</strong> Terserap</div>
            <div>📄 Resi: <strong>${m.receiptNumber}</strong></div>
          </div>
          <div style="font-size: 9px; color: #059669; font-weight: 600;">
            ✓ ${m.blockchainHash || 'Tervalidasi Audit Lapangan'}
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);

      // On marker click
      marker.on('click', () => {
        setInternalSelectedId(m.id);
        setActiveTabSide('detail');
        if (onSelectMilestone) onSelectMilestone(m);
        if (map && (map as any)._mapPane) {
          try {
            map.flyTo(m.coordinates, Math.max(map.getZoom(), 11), {
              duration: 0.8
            });
          } catch {
            // ignore
          }
        }
      });

      try {
        marker.addTo(markersGroup);
      } catch {
        // ignore
      }
    });
  }, [filteredMilestones, internalSelectedId, onSelectMilestone]);

  // When selected milestone changes externally or internally, fly to it
  const handleSelectMilestone = (m: (typeof enrichedMilestones)[0]) => {
    setInternalSelectedId(m.id);
    setActiveTabSide('detail');
    if (onSelectMilestone) onSelectMilestone(m);
    if (mapInstanceRef.current && (mapInstanceRef.current as any)._mapPane) {
      try {
        mapInstanceRef.current.flyTo(m.coordinates, 12, {
          duration: 1
        });
      } catch {
        // ignore
      }
    }
  };

  // Jump to region
  const handleJumpToRegion = (preset: RegionView) => {
    setSelectedRegion(preset.island);
    if (mapInstanceRef.current && (mapInstanceRef.current as any)._mapPane) {
      try {
        mapInstanceRef.current.flyTo(preset.center, preset.zoom, {
          duration: 1.2
        });
      } catch {
        // ignore
      }
    }
  };

  // Fit all markers
  const handleFitBounds = () => {
    if (!mapInstanceRef.current || !(mapInstanceRef.current as any)._mapPane || filteredMilestones.length === 0) return;
    try {
      const latLngs = filteredMilestones.map(m => m.coordinates);
      const bounds = L.latLngBounds(latLngs);
      mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
    } catch {
      // ignore
    }
  };

  // Reset map
  const handleResetMap = () => {
    setSelectedCategory('all');
    setSelectedStage('all');
    setSelectedRegion('all');
    setSearchQuery('');
    if (mapInstanceRef.current && (mapInstanceRef.current as any)._mapPane) {
      try {
        mapInstanceRef.current.flyTo([-2.5, 118.0], 5, { duration: 1 });
      } catch {
        // ignore
      }
    }
  };

  // Handle vote on selected milestone
  const handleVote = (id: string, isUp: boolean) => {
    if (votedMap[id] || !onVoteMilestone) return;
    onVoteMilestone(id, isUp);
    setVotedMap(prev => ({ ...prev, [id]: true }));
  };

  // Find linked campaign for current milestone
  const linkedCampaign = campaigns.find(c => c.id === currentSelectedMilestone?.campaignId) || campaigns[0];

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Header & Impact Summary Bar */}
      <div className="bg-gradient-to-br from-stone-900 via-emerald-950 to-stone-900 rounded-2xl border border-emerald-800/40 p-5 sm:p-6 text-white shadow-xl relative overflow-hidden">
        <div className="absolute right-0 -top-10 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative z-10">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-emerald-900/80 border border-emerald-600/50 px-3 py-1 rounded-full text-xs font-semibold text-emerald-300">
              <Compass className="w-3.5 h-3.5 text-amber-400 animate-spin" style={{ animationDuration: '14s' }} />
              <span>Sistem Pemantauan Geografis Berbasis Titik Koordinat Milestone</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Peta Dampak Penyaluran Bantuan & Posko Relawan
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              Visualisasi interaktif penyaluran bantuan langsung dari data milestone ledger. Setiap titik koordinat GPS diverifikasi oleh relawan lapangan dan masyarakat setempat.
            </p>
          </div>

          {/* Quick Metrics KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs shrink-0">
            <div className="bg-stone-800/70 border border-stone-700/60 p-3 rounded-xl backdrop-blur-xs">
              <div className="text-[10px] text-stone-400 font-medium">Titik Terpetakan</div>
              <div className="text-base font-extrabold text-emerald-400 tabular-nums">{mappedLocationsCount} Milestone</div>
              <div className="text-[9px] text-stone-400 mt-0.5">Semua Titik GPS</div>
            </div>

            <div className="bg-stone-800/70 border border-stone-700/60 p-3 rounded-xl backdrop-blur-xs">
              <div className="text-[10px] text-stone-400 font-medium">Penerima Manfaat</div>
              <div className="text-base font-extrabold text-amber-300 tabular-nums">{formatNumber(totalBeneficiaries)}+</div>
              <div className="text-[9px] text-emerald-400 mt-0.5">Jiwa Terbantu</div>
            </div>

            <div className="bg-stone-800/70 border border-stone-700/60 p-3 rounded-xl backdrop-blur-xs">
              <div className="text-[10px] text-stone-400 font-medium">Dana Tersalurkan</div>
              <div className="text-base font-extrabold text-emerald-400 tabular-nums">{formatRupiah(totalFundsSpent)}</div>
              <div className="text-[9px] text-stone-400 mt-0.5">100% Bebas Potongan</div>
            </div>

            <div className="bg-stone-800/70 border border-stone-700/60 p-3 rounded-xl backdrop-blur-xs">
              <div className="text-[10px] text-stone-400 font-medium">Audit Transparansi</div>
              <div className="text-base font-extrabold text-white">100% Valid</div>
              <div className="text-[9px] text-teal-300 mt-0.5">Tervalidasi Saksi</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Interactive Map Stage */}
      <div className={`bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-md overflow-hidden transition-all duration-300 ${isFullscreen ? 'fixed inset-3 z-50 flex flex-col' : 'relative'}`}>
        {/* Top Control Bar: Search & Island Presets */}
        <div className="p-3.5 bg-stone-50 dark:bg-stone-800/80 border-b border-stone-200 dark:border-stone-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
          {/* Search Box */}
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
            <input
              type="text"
              placeholder="Cari lokasi, inisiatif, atau nomor resi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white dark:bg-stone-900 text-stone-800 dark:text-stone-100 pl-9 pr-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-500 font-medium shadow-2xs"
            />
          </div>

          {/* Quick Island / Region Jump Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
            <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400 shrink-0 flex items-center gap-1 mr-1">
              <Compass className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Wilayah:</span>
            </span>
            {REGION_PRESETS.map((preset) => (
              <button
                key={preset.name}
                onClick={() => handleJumpToRegion(preset)}
                className={`px-2.5 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  selectedRegion === preset.island
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                {preset.name}
              </button>
            ))}
          </div>

          {/* Map Layer Style & Controls */}
          <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
            {/* Tile Layer Selector */}
            <div className="flex items-center bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-700 p-0.5 shadow-2xs">
              <button
                onClick={() => setTileStyle('standard')}
                className={`px-2 py-1 rounded-lg font-semibold text-[11px] transition-all cursor-pointer ${
                  tileStyle === 'standard' ? 'bg-stone-800 dark:bg-emerald-700 text-white' : 'text-stone-600 dark:text-stone-300 hover:text-stone-900'
                }`}
                title="Peta Standar OpenStreetMap"
              >
                Standar
              </button>
              <button
                onClick={() => setTileStyle('humanitarian')}
                className={`px-2 py-1 rounded-lg font-semibold text-[11px] transition-all cursor-pointer ${
                  tileStyle === 'humanitarian' ? 'bg-stone-800 dark:bg-emerald-700 text-white' : 'text-stone-600 dark:text-stone-300 hover:text-stone-900'
                }`}
                title="Peta Kemanusiaan HOT OSM"
              >
                Relief
              </button>
              <button
                onClick={() => setTileStyle('satellite')}
                className={`px-2 py-1 rounded-lg font-semibold text-[11px] transition-all cursor-pointer ${
                  tileStyle === 'satellite' ? 'bg-stone-800 dark:bg-emerald-700 text-white' : 'text-stone-600 dark:text-stone-300 hover:text-stone-900'
                }`}
                title="Citra Satelit Esri World"
              >
                Satelit
              </button>
              <button
                onClick={() => setTileStyle('dark')}
                className={`px-2 py-1 rounded-lg font-semibold text-[11px] transition-all cursor-pointer ${
                  tileStyle === 'dark' ? 'bg-stone-800 dark:bg-emerald-700 text-white' : 'text-stone-600 dark:text-stone-300 hover:text-stone-900'
                }`}
                title="Mode Gelap CartoDB"
              >
                Gelap
              </button>
            </div>

            {/* Fit All Markers */}
            <button
              onClick={handleFitBounds}
              className="p-2 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-xl border border-stone-200 dark:border-stone-700 transition-colors shadow-2xs cursor-pointer"
              title="Fokuskan Semua Titik Milestone"
            >
              <Navigation className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </button>

            {/* Reset View Button */}
            <button
              onClick={handleResetMap}
              className="p-2 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-xl border border-stone-200 dark:border-stone-700 transition-colors shadow-2xs cursor-pointer"
              title="Reset Tampilan ke Seluruh Nusantara"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Fullscreen Toggle */}
            <button
              onClick={() => setIsFullscreen(prev => !prev)}
              className="p-2 bg-white dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-xl border border-stone-200 dark:border-stone-700 transition-colors shadow-2xs cursor-pointer"
              title={isFullscreen ? 'Kecilkan Peta' : 'Perbesar Peta Layar Penuh'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Secondary Filter Bar: Category & Stage */}
        <div className="px-3.5 py-2.5 bg-stone-100/70 dark:bg-stone-800/40 border-b border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          {/* Category Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-stone-500 dark:text-stone-400 mr-1">Program:</span>
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-stone-800 dark:bg-stone-700 text-white'
                  : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:bg-stone-100'
              }`}
            >
              Semua ({enrichedMilestones.length})
            </button>
            <button
              onClick={() => setSelectedCategory('bencana')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                selectedCategory === 'bencana'
                  ? 'bg-red-700 text-white'
                  : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:bg-stone-100'
              }`}
            >
              <span>🚨</span> Tanggap Bencana
            </button>
            <button
              onClick={() => setSelectedCategory('wakaf')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                selectedCategory === 'wakaf'
                  ? 'bg-sky-700 text-white'
                  : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:bg-stone-100'
              }`}
            >
              <span>💧</span> Wakaf Air
            </button>
            <button
              onClick={() => setSelectedCategory('zakat')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                selectedCategory === 'zakat'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:bg-stone-100'
              }`}
            >
              <span>🌾</span> Zakat Produktif
            </button>
            <button
              onClick={() => setSelectedCategory('kesehatan')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                selectedCategory === 'kesehatan'
                  ? 'bg-rose-700 text-white'
                  : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:bg-stone-100'
              }`}
            >
              <span>🚑</span> Medis & Ambulans
            </button>
            <button
              onClick={() => setSelectedCategory('pendidikan')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                selectedCategory === 'pendidikan'
                  ? 'bg-amber-600 text-white'
                  : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:bg-stone-100'
              }`}
            >
              <span>📖</span> Pendidikan & Quran
            </button>
            <button
              onClick={() => setSelectedCategory('pangan')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                selectedCategory === 'pangan'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700 hover:bg-stone-100'
              }`}
            >
              <span>🍱</span> Jum'at Barokah
            </button>
          </div>

          {/* Stage Filter */}
          <div className="flex items-center gap-1 text-[11px]">
            <span className="text-stone-500 dark:text-stone-400 font-bold mr-1">Tahap:</span>
            <select
              value={selectedStage}
              onChange={(e) => setSelectedStage(e.target.value)}
              className="bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 rounded-lg px-2.5 py-1 font-semibold text-stone-700 dark:text-stone-300 outline-none cursor-pointer focus:border-emerald-600"
            >
              <option value="all">Semua Tahap Operasional</option>
              <option value="penyaluran">Penyaluran Langsung</option>
              <option value="pengadaan">Pengadaan Logistik</option>
              <option value="persiapan">Persiapan / Survei</option>
              <option value="selesai">Selesai / Terverifikasi</option>
            </select>
          </div>
        </div>

        {/* Split View Container: Leaflet Canvas + Side Drawer */}
        <div className="flex flex-col lg:flex-row relative flex-1 min-h-[500px]">
          {/* Map View Canvas */}
          <div className="flex-1 relative min-h-[420px] lg:min-h-[540px]">
            <div 
              ref={mapContainerRef} 
              className="w-full h-full min-h-[420px] lg:min-h-[540px]"
              style={{ minHeight: isFullscreen ? 'calc(100vh - 170px)' : '540px' }}
            />

            {/* Map Legend Overlay (Bottom Left) */}
            <div className="absolute bottom-4 left-4 z-20 bg-white/95 dark:bg-stone-900/95 backdrop-blur-xs p-3 rounded-xl border border-stone-200 dark:border-stone-800 shadow-lg text-[11px] space-y-2 pointer-events-auto max-w-[260px]">
              <div className="font-bold text-stone-900 dark:text-stone-100 flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-1">
                <span>Legenda Simbol Peta</span>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">{filteredMilestones.length} Titik</span>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-stone-600 dark:text-stone-300">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 shrink-0" />
                  <span>Bencana (🚨)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-600 shrink-0" />
                  <span>Wakaf (💧)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-600 shrink-0" />
                  <span>Zakat (🌾)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
                  <span>Jum'at Berkah (🍱)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-600 shrink-0" />
                  <span>Kesehatan (🚑)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                  <span>Pendidikan (📖)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Side Drawer: List of Milestones or Selected Inspection Detail */}
          <div className="w-full lg:w-96 bg-stone-50 dark:bg-stone-900/90 border-t lg:border-t-0 lg:border-l border-stone-200 dark:border-stone-800 flex flex-col max-h-[540px] overflow-hidden">
            {/* Side Tabs Header */}
            <div className="p-3 bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between text-xs font-bold">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTabSide('list')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    activeTabSide === 'list'
                      ? 'bg-stone-800 dark:bg-stone-700 text-white'
                      : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                  }`}
                >
                  Daftar Titik ({filteredMilestones.length})
                </button>
                <button
                  onClick={() => setActiveTabSide('detail')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    activeTabSide === 'detail'
                      ? 'bg-stone-800 dark:bg-stone-700 text-white'
                      : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                  }`}
                  disabled={!currentSelectedMilestone}
                >
                  Rincian Titik {currentSelectedMilestone ? '✓' : ''}
                </button>
              </div>

              {currentSelectedMilestone && activeTabSide === 'detail' && (
                <button
                  onClick={() => setActiveTabSide('list')}
                  className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 text-[11px] font-medium cursor-pointer"
                >
                  Kembali ke Daftar
                </button>
              )}
            </div>

            {/* Tab 1: Scrollable List of Filtered Milestones */}
            {activeTabSide === 'list' && (
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {filteredMilestones.length === 0 ? (
                  <div className="p-8 text-center text-stone-500 dark:text-stone-400 space-y-2">
                    <AlertCircle className="w-8 h-8 mx-auto text-stone-300 dark:text-stone-600" />
                    <p className="font-bold text-sm">Tidak ada titik yang cocok</p>
                    <p className="text-xs">Coba sesuaikan kata kunci pencarian atau ubah filter program/tahap.</p>
                    <button
                      onClick={handleResetMap}
                      className="mt-2 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      Reset Filter
                    </button>
                  </div>
                ) : (
                  filteredMilestones.map((m) => {
                    const isSelected = currentSelectedMilestone?.id === m.id;
                    const theme = getCategoryTheme(m.category, m.stage);

                    return (
                      <div
                        key={m.id}
                        onClick={() => handleSelectMilestone(m)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer text-xs space-y-2 ${
                          isSelected
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-500 shadow-sm ring-1 ring-emerald-500/50'
                            : 'bg-white dark:bg-stone-800/80 border-stone-200 dark:border-stone-700/80 hover:border-stone-300 dark:hover:border-stone-600 hover:shadow-2xs'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-base">{theme.symbol}</span>
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                                {m.island} • {m.categoryLabel}
                              </span>
                              <h4 className="font-extrabold text-stone-900 dark:text-stone-100 leading-snug line-clamp-1">
                                {m.title}
                              </h4>
                            </div>
                          </div>
                          <span 
                            className="text-[9px] font-bold px-2 py-0.5 rounded-full shrink-0 uppercase"
                            style={{ backgroundColor: `${theme.bg}15`, color: theme.bg }}
                          >
                            {m.stage}
                          </span>
                        </div>

                        <p className="text-[11px] text-stone-600 dark:text-stone-300 line-clamp-1">
                          📍 {m.location}
                        </p>

                        <div className="flex items-center justify-between text-[10px] text-stone-500 dark:text-stone-400 pt-1 border-t border-stone-100 dark:border-stone-700/60">
                          <div>
                            👥 <strong>{formatNumber(m.beneficiariesCount)}</strong> Mustahik
                          </div>
                          <div>
                            💰 <strong>{formatRupiah(m.spentAmount)}</strong>
                          </div>
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-0.5">
                            Fokus <ChevronRight className="w-3 h-3" />
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Tab 2: Selected Milestone Detailed Inspection Panel */}
            {activeTabSide === 'detail' && currentSelectedMilestone && (
              <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
                {/* Photo Header & Stage */}
                <div className="relative aspect-video rounded-xl overflow-hidden bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700">
                  <img
                    src={currentSelectedMilestone.proofImages?.[0] || 'https://images.unsplash.com/photo-1547683905-f686c993aae5?auto=format&fit=crop&w=600&q=80'}
                    alt={currentSelectedMilestone.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 left-2 flex gap-1.5 flex-wrap">
                    <span className="bg-stone-950/80 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-full">
                      {currentSelectedMilestone.categoryLabel}
                    </span>
                    <span className="bg-emerald-700 text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 uppercase">
                      <CheckCircle2 className="w-3 h-3" />
                      Tahap: {currentSelectedMilestone.stage}
                    </span>
                  </div>
                  <div className="absolute bottom-2 left-2 right-2 bg-stone-950/80 backdrop-blur-xs text-stone-200 text-[10px] p-1.5 rounded-lg flex items-center justify-between">
                    <span className="font-mono">GPS: {currentSelectedMilestone.coordinates?.join(', ') || '-'}</span>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${currentSelectedMilestone.coordinates?.[0] || -6.2088},${currentSelectedMilestone.coordinates?.[1] || 106.8456}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-400 hover:underline flex items-center gap-0.5"
                    >
                      <span>Google Maps</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>

                {/* Title & Metadata */}
                <div className="space-y-1">
                  <h3 className="font-extrabold text-stone-900 dark:text-stone-100 text-sm leading-snug">
                    {currentSelectedMilestone.title}
                  </h3>
                  <div className="text-[11px] text-emerald-800 dark:text-emerald-400 font-semibold">
                    Program: {currentSelectedMilestone.campaignTitle}
                  </div>
                  <div className="text-[11px] text-stone-600 dark:text-stone-300">
                    Lokasi: <strong>{currentSelectedMilestone.location}</strong>
                  </div>
                  <div className="text-[10px] text-stone-500 dark:text-stone-400 flex items-center gap-2 pt-0.5">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {currentSelectedMilestone.timestamp}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-mono">
                      <Hash className="w-3 h-3" />
                      Resi: {currentSelectedMilestone.receiptNumber}
                    </span>
                  </div>
                </div>

                {/* KPI Metrics Box */}
                <div className="grid grid-cols-2 gap-2 bg-stone-100/80 dark:bg-stone-800/80 p-3 rounded-xl border border-stone-200 dark:border-stone-700">
                  <div>
                    <div className="text-[10px] text-stone-500 dark:text-stone-400">Penerima Manfaat</div>
                    <div className="font-bold text-stone-900 dark:text-stone-100 text-sm tabular-nums">
                      {formatNumber(currentSelectedMilestone.beneficiariesCount)} Mustahik
                    </div>
                    <div className="text-[9px] text-emerald-600 dark:text-emerald-400 font-semibold">
                      Tervalidasi Saksi Lapangan
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] text-stone-500 dark:text-stone-400">Alokasi Dana Terserap</div>
                    <div className="font-extrabold text-emerald-800 dark:text-emerald-400 text-sm tabular-nums">
                      {formatRupiah(currentSelectedMilestone.spentAmount)}
                    </div>
                    <div className="text-[9px] text-stone-500 dark:text-stone-400">
                      Bebas Potongan (0%)
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-stone-700 dark:text-stone-300">Deskripsi Aktivitas Penyaluran:</div>
                  <p className="text-[11px] text-stone-600 dark:text-stone-300 leading-relaxed">
                    {currentSelectedMilestone.description}
                  </p>
                </div>

                {/* Verification Audit Log & Voting */}
                <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl space-y-2">
                  <div className="flex items-center justify-between text-emerald-900 dark:text-emerald-300 font-bold text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>Audit Integritas Lapangan</span>
                    </div>
                    <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 px-2 py-0.5 rounded-full">
                      {currentSelectedMilestone.verifiedByCommunity.votesValid} Suara Sah
                    </span>
                  </div>

                  <div className="text-[10px] text-emerald-800 dark:text-emerald-300">
                    Saksi / Verifikator: <strong>{currentSelectedMilestone.verifiedByCommunity.verifierNames.join(', ')}</strong>
                  </div>

                  <div className="text-[9px] text-emerald-700 dark:text-emerald-400 font-mono break-all">
                    Hash: {currentSelectedMilestone.blockchainHash}
                  </div>

                  {/* Public Validation Button */}
                  {onVoteMilestone && (
                    <div className="pt-1 flex items-center gap-2">
                      <button
                        onClick={() => handleVote(currentSelectedMilestone.id, true)}
                        disabled={votedMap[currentSelectedMilestone.id]}
                        className={`flex-1 py-1.5 px-2 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          votedMap[currentSelectedMilestone.id]
                            ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 cursor-default'
                            : 'bg-white dark:bg-stone-800 hover:bg-emerald-50 dark:hover:bg-emerald-950 text-stone-700 dark:text-stone-200 border border-stone-200 dark:border-stone-700 shadow-2xs hover:border-emerald-400'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>{votedMap[currentSelectedMilestone.id] ? 'Tervalidasi' : 'Konfirmasi Validitas'}</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Action CTAs */}
                <div className="space-y-2 pt-1">
                  {onOpenDonateModal && (
                    <button
                      onClick={() => onOpenDonateModal(linkedCampaign)}
                      className="w-full bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs py-2.5 rounded-xl shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <HeartHandshake className="w-4 h-4 text-emerald-200" />
                      <span>Salurkan Bantuan ke Program Ini</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      if (mapInstanceRef.current && (mapInstanceRef.current as any)._mapPane && currentSelectedMilestone?.coordinates) {
                        try {
                          mapInstanceRef.current.flyTo(currentSelectedMilestone.coordinates, 14, { duration: 1 });
                        } catch {
                          // ignore
                        }
                      }
                    }}
                    className="w-full bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 font-semibold text-xs py-2 rounded-xl border border-stone-300 dark:border-stone-700 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>Zoom Koordinat Lapangan</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
