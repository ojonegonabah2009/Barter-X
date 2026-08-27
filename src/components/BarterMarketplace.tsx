import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Bell,
  BadgeCheck,
  Star,
  MapPin,
  Sparkles,
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
  Filter,
  Heart,
  PlusCircle,
  MessageSquare,
  User,
  Home,
  ShieldCheck,
  X,
  Send,
  Zap,
  CheckCircle2,
  Car,
  Smartphone,
  Building,
  Shirt,
  Wrench,
  Music,
  Palette,
  Package,
  Layers,
  Check,
  Share2,
  Flame,
  Clock,
  ExternalLink,
  SlidersHorizontal,
  RefreshCw,
  Compass,
} from 'lucide-react';
import { BarterLogo } from './BarterLogo';

// Database-backed categories mapping
export interface MarketplaceCategory {
  id: string;
  name: string;
  icon: string;
  count: number;
}

export interface MarketplaceItem {
  id: string;
  title: string;
  category: string;
  estimatedValueTier: string;
  tierColor: string;
  proximity: string;
  city: string;
  state: string;
  image: string;
  ownerName: string;
  ownerTrustRating: number;
  isOwnerVerified: boolean;
  isBoosted?: boolean;
  description: string;
  desiredTrade: string;
  condition: string;
  listedAt: string;
}

const CATEGORIES: MarketplaceCategory[] = [
  { id: 'all', name: 'All Swaps', icon: '🔥', count: 48 },
  { id: 'vehicles', name: 'Vehicles', icon: '🚗', count: 12 },
  { id: 'tech', name: 'Tech & Gadgets', icon: '📱', count: 15 },
  { id: 'property', name: 'Real Estate', icon: '🏡', count: 4 },
  { id: 'fashion', name: 'Fashion & Luxury', icon: '👕', count: 9 },
  { id: 'services', name: 'Pro Services', icon: '🛠️', count: 8 },
  { id: 'instruments', name: 'Instruments', icon: '🎸', count: 6 },
  { id: 'art', name: 'Art & Antiques', icon: '🎨', count: 5 },
];

const PROMO_BANNERS = [
  {
    id: 'b1',
    headline: 'Swap Your SUV Today',
    subline: 'Safe, Multi-Party Verified Escrow. No Cash Needed.',
    badge: 'FEATURED DIRECT SWAP',
    tagline: 'Trade 2022 Genesis SUV ➔ Classic Vintage & Tech Kit',
    bgGradient: 'from-[#0F2C59] via-[#1E3A8A] to-[#0A192F]',
    accentColor: '#F97316',
    image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'b2',
    headline: 'Prime Lakefront Villa ↔ Commercial Loft',
    subline: 'Legally Binding Smart Escrow Contracts for High-Value Asset Exchange.',
    badge: 'PROPERTY EXCHANGE',
    tagline: 'Direct Title Transfer Protocol • Verified Deed',
    bgGradient: 'from-[#111827] via-[#0F2C59] to-[#1E293B]',
    accentColor: '#38BDF8',
    image: 'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=800&q=80',
  },
  {
    id: 'b3',
    headline: '3-Way Circular Barter Engine',
    subline: 'Elena trades Camera ➔ Marcus trades Drone ➔ Sophia trades Mac Studio.',
    badge: 'AI GRAPH LOOP',
    tagline: 'Zero Deadlocks • 100% Guaranteed Fulfilled Swaps',
    bgGradient: 'from-[#1E1B4B] via-[#0F2C59] to-[#311042]',
    accentColor: '#A855F7',
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
  },
];

const INITIAL_ITEMS: MarketplaceItem[] = [
  {
    id: 'item-101',
    title: '2023 Tesla Model 3 Performance (Clean Title)',
    category: 'vehicles',
    estimatedValueTier: 'Car / Vehicle ($45k-$55k)',
    tierColor: 'bg-orange-50 text-orange-700 border-orange-200',
    proximity: '0.8 mi away',
    city: 'Austin',
    state: 'TX',
    image: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?auto=format&fit=crop&w=800&q=80',
    ownerName: 'Marcus Vance',
    ownerTrustRating: 4.95,
    isOwnerVerified: true,
    isBoosted: true,
    description: 'Track package with 18k miles, pristine battery health. Looking for sports boat, camper RV, or heavy construction excavator equipment.',
    desiredTrade: 'Boats, Campers, or Solar Equipment',
    condition: 'Mint / Clean Title',
    listedAt: '12 mins ago',
  },
  {
    id: 'item-102',
    title: 'Apple Mac Studio M2 Ultra (128GB Unified RAM)',
    category: 'tech',
    estimatedValueTier: 'High Tech Pro ($4k-$6k)',
    tierColor: 'bg-blue-50 text-blue-800 border-blue-200',
    proximity: '1.4 mi away',
    city: 'Austin',
    state: 'TX',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=800&q=80',
    ownerName: 'Elena Rostova',
    ownerTrustRating: 4.98,
    isOwnerVerified: true,
    isBoosted: true,
    description: 'Maxed out editing workstation with 4TB SSD. Swapping for Sony FX6 camera body or high-end Leica glass.',
    desiredTrade: 'Cinema Rig or Leica Optics',
    condition: 'Mint in Box',
    listedAt: '34 mins ago',
  },
  {
    id: 'item-103',
    title: 'Architect-Designed Solar Tiny Home on Wheels',
    category: 'property',
    estimatedValueTier: 'Real Estate ($75k-$95k)',
    tierColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    proximity: '3.2 mi away',
    city: 'Round Rock',
    state: 'TX',
    image: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=800&q=80',
    ownerName: 'David K.',
    ownerTrustRating: 4.88,
    isOwnerVerified: true,
    isBoosted: false,
    description: 'Fully off-grid solar-equipped timber dwelling with cedar hot tub. Looking for rural land parcel or waterfront boat slip.',
    desiredTrade: 'Land Acres, Airstream, or Lot',
    condition: 'Brand New Construction',
    listedAt: '1 hour ago',
  },
  {
    id: 'item-104',
    title: '1974 Vintage Rolex Submariner (Ref. 1680)',
    category: 'fashion',
    estimatedValueTier: 'Luxury Timepiece ($12k-$16k)',
    tierColor: 'bg-amber-50 text-amber-900 border-amber-200',
    proximity: '2.1 mi away',
    city: 'Austin',
    state: 'TX',
    image: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
    ownerName: 'Sophia Lin',
    ownerTrustRating: 5.0,
    isOwnerVerified: true,
    isBoosted: true,
    description: 'Authentic red-line dial with box and papers. Wanting to swap for Ducati motorcycle or professional audio recording setup.',
    desiredTrade: 'Ducati Panigale or Studio Gear',
    condition: 'Collector Vintage',
    listedAt: '2 hours ago',
  },
  {
    id: 'item-105',
    title: 'DJI Inspire 3 Pro 8K Cinema Drone Bundle',
    category: 'tech',
    estimatedValueTier: 'Commercial Cinema ($14k-$18k)',
    tierColor: 'bg-blue-50 text-blue-800 border-blue-200',
    proximity: '4.8 mi away',
    city: 'Cedar Park',
    state: 'TX',
    image: 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?auto=format&fit=crop&w=800&q=80',
    ownerName: 'Alex Rivera',
    ownerTrustRating: 4.92,
    isOwnerVerified: true,
    isBoosted: false,
    description: 'Dual operator controllers, 6 TB51 batteries, and Zenmuse X9-8K Air gimbal. Looking for work van or high-end 3D printer farm.',
    desiredTrade: 'Ford Transit Van or CNC Mill',
    condition: 'Excellent',
    listedAt: '3 hours ago',
  },
  {
    id: 'item-106',
    title: '100 Hours Senior Full-Stack AI Architecture & Dev',
    category: 'services',
    estimatedValueTier: 'Executive B2B ($15k Value)',
    tierColor: 'bg-purple-50 text-purple-800 border-purple-200',
    proximity: 'Remote / Global',
    city: 'Austin',
    state: 'TX',
    image: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80',
    ownerName: 'Kenji Takahashi',
    ownerTrustRating: 5.0,
    isOwnerVerified: true,
    isBoosted: false,
    description: 'Ex-Google Staff Engineer offering full-stack TypeScript/PostgreSQL/Gemini architecture. Swapping for classic motorcycle or music gear.',
    desiredTrade: 'Triumph Thruxton or Acoustic Guitar',
    condition: 'Professional Retainer',
    listedAt: '4 hours ago',
  },
  {
    id: 'item-107',
    title: 'Gibson 1959 Les Paul Standard Reissue Custom Shop',
    category: 'instruments',
    estimatedValueTier: 'Vintage Instrument ($6k-$8k)',
    tierColor: 'bg-amber-50 text-amber-900 border-amber-200',
    proximity: '1.9 mi away',
    city: 'Austin',
    state: 'TX',
    image: 'https://images.unsplash.com/photo-1516924962500-2b4b3b99ea02?auto=format&fit=crop&w=800&q=80',
    ownerName: 'Liam O’Connor',
    ownerTrustRating: 4.87,
    isOwnerVerified: true,
    isBoosted: false,
    description: 'Murphy Lab Ultra Light Aged in Bourbon Burst. Original Lifton case and certificate of authenticity.',
    desiredTrade: 'Synthesizer Wall or Rolex Explorer',
    condition: 'Pristine Collector',
    listedAt: '5 hours ago',
  },
  {
    id: 'item-108',
    title: '2021 Yamaha YZF-R1 Superbike (Low Mileage)',
    category: 'vehicles',
    estimatedValueTier: 'Powersports ($15k-$18k)',
    tierColor: 'bg-orange-50 text-orange-700 border-orange-200',
    proximity: '6.4 mi away',
    city: 'Georgetown',
    state: 'TX',
    image: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80',
    ownerName: 'Chloe Bennett',
    ownerTrustRating: 4.94,
    isOwnerVerified: true,
    isBoosted: true,
    description: 'Akrapovic full titanium exhaust, quickshifter, and race map. Trade for luxury watch collection or vintage camper.',
    desiredTrade: 'Rolex/Omega or Vintage Airstream',
    condition: 'Immaculate',
    listedAt: '6 hours ago',
  },
  {
    id: 'item-109',
    title: 'Hasselblad 907X 50C Medium Format Mirrorless',
    category: 'tech',
    estimatedValueTier: 'Medium Format ($7k-$9k)',
    tierColor: 'bg-blue-50 text-blue-800 border-blue-200',
    proximity: '3.5 mi away',
    city: 'Austin',
    state: 'TX',
    image: 'https://images.unsplash.com/photo-1502982720700-befe97e2ff97?auto=format&fit=crop&w=800&q=80',
    ownerName: 'Nadia Thorne',
    ownerTrustRating: 4.96,
    isOwnerVerified: true,
    isBoosted: false,
    description: 'Special edition with 45mm F4 lens and optical viewfinder. Trade for electric dirt bike or high-end sound mixing desk.',
    desiredTrade: 'Surron Ultra Bee or Neve Console',
    condition: 'Like New',
    listedAt: '7 hours ago',
  },
  {
    id: 'item-110',
    title: 'Hermès Birkin 35 Togo Leather in Gold (Palladium HW)',
    category: 'fashion',
    estimatedValueTier: 'Ultra Luxury ($18k-$24k)',
    tierColor: 'bg-amber-50 text-amber-900 border-amber-200',
    proximity: '1.2 mi away',
    city: 'Austin',
    state: 'TX',
    image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80',
    ownerName: 'Genevieve Duprès',
    ownerTrustRating: 5.0,
    isOwnerVerified: true,
    isBoosted: true,
    description: 'Receipt, dust bag, rain coat, box, and clochette included. Swapping for classic Porsche 911 project or fine art prints.',
    desiredTrade: 'Classic Car, Art, or Gold',
    condition: 'Excellent / With Receipt',
    listedAt: '8 hours ago',
  },
];

export const BarterMarketplace: React.FC = () => {
  // Splash Screen State (Smart 10s on first open, 2s on subsequent)
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [isExitingSplash, setIsExitingSplash] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [loadingText, setLoadingText] = useState<string>('Initializing Escrow Engine...');
  const [isFirstLaunchOfDay, setIsFirstLaunchOfDay] = useState<boolean>(true);

  // Core Marketplace Navigation & Filter State
  const [activeTab, setActiveTab] = useState<'home' | 'wishlist' | 'messages' | 'profile'>('home');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [items, setItems] = useState<MarketplaceItem[]>(INITIAL_ITEMS);
  const [savedWishlist, setSavedWishlist] = useState<string[]>(['item-101', 'item-104']);
  const [notificationCount, setNotificationCount] = useState<number>(3);
  const [sortBy, setSortBy] = useState<'proximity' | 'value' | 'trust' | 'recent'>('proximity');

  // Carousel State
  const [currentBannerIndex, setCurrentBannerIndex] = useState<number>(0);

  // Propose Swap Modal State
  const [selectedSwapItem, setSelectedSwapItem] = useState<MarketplaceItem | null>(null);
  const [myOfferedItemTitle, setMyOfferedItemTitle] = useState<string>('');
  const [proposalSentSuccess, setProposalSentSuccess] = useState<boolean>(false);

  // Post New Item Modal State
  const [isPostItemOpen, setIsPostItemOpen] = useState<boolean>(false);
  const [newItemTitle, setNewItemTitle] = useState<string>('');
  const [newItemCategory, setNewItemCategory] = useState<string>('vehicles');
  const [newItemTier, setNewItemTier] = useState<string>('Car / Vehicle ($10k-$50k)');
  const [newItemTradeFor, setNewItemTradeFor] = useState<string>('');
  const [newItemDesc, setNewItemDesc] = useState<string>('');
  const [postSuccess, setPostSuccess] = useState<boolean>(false);

  // Splash Screen Timer Logic (Glitch-free timestamp delta with smooth exit transition)
  useEffect(() => {
    const lastSessionKey = 'barterx_last_launch_timestamp';
    const lastLaunch = localStorage.getItem(lastSessionKey);
    const now = Date.now();
    const isFirstTime = !lastLaunch || now - parseInt(lastLaunch, 10) > 1000 * 60 * 60 * 12;

    setIsFirstLaunchOfDay(isFirstTime);
    localStorage.setItem(lastSessionKey, now.toString());

    // 10 seconds on first launch of the day, 2 seconds for subsequent opens
    const totalDurationMs = isFirstTime ? 10000 : 2000;
    const startTime = Date.now();

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, (elapsed / totalDurationMs) * 100);

      setProgress(pct);

      if (pct < 30) {
        setLoadingText('Connecting PostgreSQL 14+ Escrow Matrix...');
      } else if (pct < 65) {
        setLoadingText('Scanning 2-Way & 3-Way Circular Trade Loops...');
      } else if (pct < 90) {
        setLoadingText('Verifying Cryptographic Digital Contracts...');
      } else {
        setLoadingText('Welcome to BarterX Network!');
      }

      if (pct >= 100) {
        clearInterval(interval);
        setIsExitingSplash(true);
        setTimeout(() => {
          setShowSplash(false);
          setIsExitingSplash(false);
        }, 450);
      }
    }, 25);

    return () => clearInterval(interval);
  }, []);

  const handleSkipSplash = () => {
    setIsExitingSplash(true);
    setTimeout(() => {
      setShowSplash(false);
      setIsExitingSplash(false);
    }, 350);
  };

  // Banner Auto-advance
  useEffect(() => {
    if (showSplash) return;
    const bannerTimer = setInterval(() => {
      setCurrentBannerIndex((prev) => (prev + 1) % PROMO_BANNERS.length);
    }, 6000);
    return () => clearInterval(bannerTimer);
  }, [showSplash]);

  // Wishlist Hook Toggle
  const toggleWishlist = (itemId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSavedWishlist((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  // Handle Propose Swap Submission
  const handleProposeSwap = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myOfferedItemTitle) return;

    setProposalSentSuccess(true);
    setTimeout(() => {
      setProposalSentSuccess(false);
      setSelectedSwapItem(null);
      setMyOfferedItemTitle('');
      setNotificationCount((prev) => prev + 1);
    }, 2000);
  };

  // Handle New Item Creation
  const handleCreateListing = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemTitle) return;

    const created: MarketplaceItem = {
      id: `item-${Date.now()}`,
      title: newItemTitle,
      category: newItemCategory,
      estimatedValueTier: newItemTier,
      tierColor: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      proximity: '0.1 mi away (Just posted)',
      city: 'Austin',
      state: 'TX',
      image:
        newItemCategory === 'vehicles'
          ? 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80'
          : newItemCategory === 'property'
          ? 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80'
          : newItemCategory === 'fashion'
          ? 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80'
          : 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=800&q=80',
      ownerName: 'Alex Mercer (You)',
      ownerTrustRating: 5.0,
      isOwnerVerified: true,
      isBoosted: true,
      description: newItemDesc || 'Brand new listing ready for trade proposals.',
      desiredTrade: newItemTradeFor || 'Open to all equivalent tier offers.',
      condition: 'Pristine / Verified',
      listedAt: 'Just now',
    };

    setItems([created, ...items]);
    setPostSuccess(true);
    setTimeout(() => {
      setPostSuccess(false);
      setIsPostItemOpen(false);
      setNewItemTitle('');
      setNewItemDesc('');
      setNewItemTradeFor('');
      setActiveTab('home');
    }, 1500);
  };

  // Filter & Sort items
  const filteredItems = items
    .filter((item) => {
      const matchesCategory =
        selectedCategory === 'all' || item.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchesSearch =
        searchQuery === '' ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.desiredTrade.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.ownerName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'trust') return b.ownerTrustRating - a.ownerTrustRating;
      if (sortBy === 'recent') return a.listedAt.includes('now') || a.listedAt.includes('mins') ? -1 : 1;
      return 0; // Default order
    });

  // Replay splash screen
  const triggerReplaySplash = () => {
    setProgress(0);
    setIsExitingSplash(false);
    setShowSplash(true);
    const replayDurationMs = 2200;
    const startTime = Date.now();

    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, (elapsed / replayDurationMs) * 100);
      setProgress(pct);

      if (pct >= 100) {
        clearInterval(timer);
        setIsExitingSplash(true);
        setTimeout(() => {
          setShowSplash(false);
          setIsExitingSplash(false);
        }, 400);
      }
    }, 25);
  };

  return (
    <div className="relative min-h-screen bg-[#F8FAFC] text-slate-900 font-sans antialiased pb-20 md:pb-8 select-none overflow-x-hidden">
      {/* ---------------------------------------------------- */}
      {/* 1. EPIC RESPONSIVE SPLASH SCREEN                     */}
      {/* ---------------------------------------------------- */}
      {showSplash && (
        <div
          id="barterx-splash-screen"
          className={`fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#030712] text-white p-4 sm:p-6 md:p-8 overflow-hidden transition-all duration-400 ease-out ${
            isExitingSplash ? 'opacity-0 scale-[0.98] pointer-events-none' : 'opacity-100 scale-100'
          }`}
        >
          {/* Subtle top ambient glow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 sm:w-96 md:w-[32rem] h-72 sm:h-96 md:h-[32rem] bg-[#0F2C59]/40 blur-3xl rounded-full pointer-events-none"></div>

          {/* Top Status Header */}
          <div className="w-full max-w-5xl flex justify-between items-center z-10 pt-1 sm:pt-2 px-2">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#F97316] animate-ping"></span>
              <span className="text-[10px] sm:text-xs font-mono tracking-widest text-slate-400 uppercase">
                Zero Money • Smart Escrow
              </span>
            </div>
            <button
              id="btn-skip-splash"
              onClick={handleSkipSplash}
              className="text-[11px] sm:text-xs font-semibold text-slate-300 hover:text-white bg-white/10 hover:bg-white/20 border border-white/15 px-3.5 py-1 sm:py-1.5 rounded-full transition cursor-pointer"
            >
              Skip Intro ➔
            </button>
          </div>

          {/* Central Brand Element with Responsive Breathing Neon Glow */}
          <div className="flex flex-col items-center justify-center my-auto text-center z-10 space-y-4 sm:space-y-5 px-4 w-full max-w-lg">
            {/* Scaled Logo with Pulse */}
            <div className="relative flex items-center justify-center p-2 sm:p-4">
              <div className="absolute inset-0 bg-[#F97316]/25 blur-3xl rounded-full animate-pulse"></div>
              <div className="transform scale-95 sm:scale-105 md:scale-110 transition-transform">
                <BarterLogo
                  size={145}
                  glow={true}
                  withText={true}
                  textColor="#FFFFFF"
                  subtextColor="#F97316"
                />
              </div>
            </div>

            <p className="text-[11px] sm:text-xs text-slate-400 max-w-xs sm:max-w-sm mx-auto font-mono leading-relaxed">
              Global direct & 3-way circular asset exchange without fiat currency.
            </p>
          </div>

          {/* Smart-Timer Loading Bar - Constrained for Mobile */}
          <div className="w-full max-w-xs sm:max-w-md md:max-w-lg space-y-2.5 sm:space-y-3 z-10 pb-4 sm:pb-6 px-2">
            <div className="flex justify-between items-center text-[11px] sm:text-xs font-mono">
              <span className="text-slate-400 flex items-center gap-1.5 truncate max-w-[220px] sm:max-w-none">
                <Zap className="h-3.5 w-3.5 text-[#F97316] shrink-0" />
                <span className="truncate">{loadingText}</span>
              </span>
              <span className="text-[#F97316] font-bold shrink-0">{Math.round(progress)}%</span>
            </div>

            {/* Progress Track */}
            <div className="h-2 sm:h-2.5 w-full bg-slate-900 border border-slate-800 rounded-full overflow-hidden p-0.5 shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-[#0F2C59] via-[#F97316] to-[#FB923C] rounded-full transition-all duration-75 ease-linear shadow-[0_0_12px_rgba(249,115,22,0.8)]"
                style={{ width: `${progress}%` }}
              ></div>
            </div>

            <div className="flex justify-between items-center text-[9px] sm:text-[10px] text-slate-500 font-mono">
              <span>{isFirstLaunchOfDay ? '10s First Launch' : 'Instant Session'}</span>
              <span>PostgreSQL 14+ Escrow Matrix</span>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* 2. TOP BANNER NOTICE                                 */}
      {/* ---------------------------------------------------- */}
      <div className="bg-[#0F2C59] text-white text-xs px-3 sm:px-6 lg:px-8 py-2 flex items-center justify-between border-b border-blue-900/50">
        <div className="flex items-center gap-2 overflow-hidden text-ellipsis whitespace-nowrap">
          <span className="bg-[#F97316] text-white font-bold text-[9px] sm:text-[10px] uppercase px-2 py-0.5 rounded-full shrink-0">
            Zero Cash
          </span>
          <span className="hidden sm:inline text-slate-200 truncate">
            Every transaction is 100% legal barter with smart digital escrow contracts.
          </span>
          <span className="sm:hidden text-slate-200 truncate text-[11px]">
            100% Money-Free Verified Swaps
          </span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            onClick={triggerReplaySplash}
            className="text-[10px] sm:text-[11px] font-semibold text-orange-400 hover:text-orange-300 underline cursor-pointer"
          >
            Replay Intro
          </button>
          <span className="text-slate-400 hidden sm:inline">|</span>
          <span className="text-[10px] sm:text-[11px] text-slate-300 font-mono hidden sm:inline">Austin, TX</span>
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* 3. FLUID STICKY HEADER & SEARCH BAR                  */}
      {/* ---------------------------------------------------- */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-4">
          
          {/* Top Row on Mobile: Brand Logo + Quick Controls */}
          <div className="flex items-center justify-between gap-3 w-full md:w-auto">
            {/* Brand Logo & Name */}
            <div
              onClick={() => {
                setActiveTab('home');
                setSelectedCategory('all');
              }}
              className="flex items-center gap-2 sm:gap-2.5 cursor-pointer shrink-0 group"
            >
              <BarterLogo size={34} className="group-hover:scale-105 transition-transform" />
              <div>
                <div className="flex items-center gap-0.5 sm:gap-1">
                  <span className="font-mono text-base sm:text-lg font-black tracking-tight text-[#0F2C59]">
                    BARTER
                  </span>
                  <span className="font-mono text-base sm:text-lg font-black tracking-tight text-[#F97316]">
                    X
                  </span>
                </div>
                <span className="block text-[8px] sm:text-[9px] uppercase tracking-wider font-bold text-[#F97316] -mt-1">
                  Seamless Swapping
                </span>
              </div>
            </div>

            {/* Mobile Actions: Post Item & Notification */}
            <div className="flex items-center gap-2 md:hidden">
              <button
                onClick={() => setIsPostItemOpen(true)}
                className="bg-[#F97316] text-white px-2.5 py-1 rounded-full text-[11px] font-extrabold flex items-center gap-1 shadow-xs"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>Post</span>
              </button>

              <button
                onClick={() => setActiveTab('messages')}
                className="p-1.5 rounded-full bg-slate-100 text-slate-700 relative"
              >
                <Bell className="h-4 w-4" />
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-[#F97316] text-white text-[9px] font-bold h-4 w-4 rounded-full flex items-center justify-center">
                    {notificationCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Responsive Search Bar: Full-Width on Mobile, Centered & Constrained on Desktop */}
          <div className="w-full md:flex-1 md:max-w-md lg:max-w-xl xl:max-w-2xl relative">
            <div className="relative flex items-center">
              <Search className="absolute left-3.5 h-4 w-4 text-slate-400" />
              <input
                id="marketplace-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search items, Tesla, Rolex, or trade skills..."
                className="w-full pl-10 pr-20 sm:pr-24 py-2 sm:py-2.5 text-xs sm:text-sm bg-slate-100/90 border border-slate-200 rounded-full focus:bg-white focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/20 focus:outline-hidden transition"
              />
              {searchQuery ? (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-14 sm:right-16 text-slate-400 hover:text-slate-600 p-1"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
              <button
                onClick={() => {}}
                className="absolute right-1.5 bg-[#F97316] hover:bg-orange-600 active:bg-orange-700 text-white px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition shadow-xs flex items-center gap-1 cursor-pointer"
              >
                <span>Find</span>
              </button>
            </div>
          </div>

          {/* Desktop Dual-Mode Navigation Menu (Transformed from Bottom Tab Bar) */}
          <div className="hidden md:flex items-center gap-2 lg:gap-4 shrink-0">
            {/* Navigation Tabs on Desktop */}
            <nav className="flex items-center gap-1 bg-slate-100 p-1 rounded-full border border-slate-200">
              <button
                onClick={() => setActiveTab('home')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 ${
                  activeTab === 'home'
                    ? 'bg-[#0F2C59] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Home className="h-3.5 w-3.5" />
                <span>Feed</span>
              </button>

              <button
                onClick={() => setActiveTab('wishlist')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 relative ${
                  activeTab === 'wishlist'
                    ? 'bg-[#0F2C59] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <Heart className="h-3.5 w-3.5" />
                <span>Hooks</span>
                {savedWishlist.length > 0 && (
                  <span className="bg-[#F97316] text-white text-[9px] px-1.5 py-0.2 rounded-full font-black">
                    {savedWishlist.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('messages')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-1.5 relative ${
                  activeTab === 'messages'
                    ? 'bg-[#0F2C59] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Messages</span>
                {notificationCount > 0 && (
                  <span className="bg-[#F97316] text-white text-[9px] px-1.5 py-0.2 rounded-full font-black">
                    {notificationCount}
                  </span>
                )}
              </button>
            </nav>

            {/* Desktop Post Item Action */}
            <button
              onClick={() => setIsPostItemOpen(true)}
              className="flex items-center gap-1.5 bg-[#0F2C59] hover:bg-[#153e7d] text-white px-3.5 py-2 rounded-full text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <PlusCircle className="h-4 w-4 text-[#F97316]" />
              <span className="whitespace-nowrap">Post Swap Item</span>
            </button>

            {/* Desktop User Profile Avatar */}
            <div
              onClick={() => setActiveTab('profile')}
              className="flex items-center gap-2 pl-1 cursor-pointer group"
              title="View Your Verified Profile"
            >
              <div className="relative">
                <img
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80"
                  alt="Verified User"
                  className="h-8 w-8 lg:h-9 lg:w-9 rounded-full object-cover border-2 border-[#0F2C59] shadow-xs group-hover:scale-105 transition"
                />
                <div
                  className="absolute -bottom-1 -right-1 bg-[#F97316] text-white rounded-full p-0.5 ring-2 ring-white shadow-xs"
                  title="Identity Verified by BarterX"
                >
                  <Check className="h-2 w-2 stroke-[3]" />
                </div>
              </div>
              <div className="hidden xl:block text-left">
                <div className="text-xs font-bold text-slate-900 leading-tight">Alex Mercer</div>
                <div className="text-[10px] text-emerald-600 font-semibold flex items-center gap-0.5">
                  <Star className="h-2.5 w-2.5 fill-emerald-500 text-emerald-500" />
                  <span>4.98 (24 Swaps)</span>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Horizontal Category Ribbon */}
        <div className="border-t border-slate-100 bg-white">
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto py-2 no-scrollbar scroll-smooth">
              {CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    id={`cat-btn-${cat.id}`}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition duration-150 border cursor-pointer ${
                      isSelected
                        ? 'bg-[#0F2C59] text-white border-[#0F2C59] shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xs sm:text-sm">{cat.icon}</span>
                    <span>{cat.name}</span>
                    <span
                      className={`text-[9px] sm:text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                        isSelected ? 'bg-[#F97316] text-white' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* ---------------------------------------------------- */}
      {/* 4. MAIN FLUID VIEWPORT CONTAINER                     */}
      {/* ---------------------------------------------------- */}
      <main className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 space-y-4 sm:space-y-6">

        {/* Hero Banner Carousel (Jumia / AliExpress style) */}
        {activeTab === 'home' && (
          <div className="relative rounded-2xl overflow-hidden shadow-md border border-slate-200 bg-slate-950 text-white min-h-[190px] sm:min-h-[240px] md:min-h-[270px]">
            {PROMO_BANNERS.map((banner, idx) => {
              const isActive = idx === currentBannerIndex;
              return (
                <div
                  key={banner.id}
                  className={`absolute inset-0 transition-opacity duration-700 ease-in-out flex flex-col md:flex-row items-center justify-between p-4 sm:p-6 md:p-8 bg-gradient-to-r ${banner.bgGradient} ${
                    isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  {/* Left Hero Copy */}
                  <div className="space-y-2 sm:space-y-3 max-w-xl z-10 text-left w-full">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider px-2 sm:px-2.5 py-0.5 rounded-full text-white shadow-xs"
                        style={{ backgroundColor: banner.accentColor }}
                      >
                        {banner.badge}
                      </span>
                      <span className="text-[10px] sm:text-xs font-mono text-slate-300 truncate">
                        {banner.tagline}
                      </span>
                    </div>

                    <h2 className="text-lg sm:text-2xl md:text-3xl lg:text-4xl font-extrabold text-white leading-tight">
                      {banner.headline}
                    </h2>

                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-md line-clamp-2 sm:line-clamp-none">
                      {banner.subline}
                    </p>

                    <div className="pt-1 sm:pt-2 flex items-center gap-2 sm:gap-3">
                      <button
                        onClick={() => setIsPostItemOpen(true)}
                        className="bg-[#F97316] hover:bg-orange-600 text-white px-4 sm:px-5 py-1.5 sm:py-2 rounded-xl text-xs font-extrabold transition shadow-lg flex items-center gap-1.5 transform active:scale-95 cursor-pointer"
                      >
                        <ArrowRightLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        <span>List Your Swap</span>
                      </button>
                      <button
                        onClick={() => setSelectedCategory('vehicles')}
                        className="bg-white/10 hover:bg-white/20 text-white border border-white/20 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition cursor-pointer"
                      >
                        Explore Vault
                      </button>
                    </div>
                  </div>

                  {/* Right Hero Image Card (Responsive preview) */}
                  <div className="hidden md:block relative w-60 lg:w-72 h-36 lg:h-44 rounded-xl overflow-hidden border-2 border-white/20 shadow-2xl shrink-0 group">
                    <img
                      src={banner.image}
                      alt={banner.headline}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-3">
                      <div className="text-left">
                        <span className="text-[9px] font-bold text-orange-400 uppercase">Live Vault Item</span>
                        <div className="text-xs font-bold text-white">Austin Metro Verified</div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Slider Navigation Dots & Arrows */}
            <div className="absolute bottom-2 sm:bottom-3 left-4 sm:left-8 z-20 flex items-center gap-1.5 sm:gap-2">
              {PROMO_BANNERS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentBannerIndex(i)}
                  className={`h-1.5 sm:h-2 rounded-full transition-all cursor-pointer ${
                    i === currentBannerIndex ? 'w-5 sm:w-6 bg-[#F97316]' : 'w-1.5 sm:w-2 bg-white/40'
                  }`}
                />
              ))}
            </div>

            <div className="absolute bottom-2 sm:bottom-3 right-3 sm:right-4 z-20 flex items-center gap-1">
              <button
                onClick={() =>
                  setCurrentBannerIndex(
                    (prev) => (prev - 1 + PROMO_BANNERS.length) % PROMO_BANNERS.length
                  )
                }
                className="p-1 sm:p-1.5 rounded-full bg-black/40 hover:bg-black/70 text-white transition cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>
              <button
                onClick={() =>
                  setCurrentBannerIndex((prev) => (prev + 1) % PROMO_BANNERS.length)
                }
                className="p-1 sm:p-1.5 rounded-full bg-black/40 hover:bg-black/70 text-white transition cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* JUMIA-STYLE FLUID PRODUCT FEED GRID                  */}
        {/* Phone: 2-cols | Tablet: 3-cols | Desktop: 4-5 cols   */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'home' && (
          <div className="space-y-3 sm:space-y-4">
            {/* E-Commerce Breadcrumb Navigation & Active Department Indicator */}
            <div
              id="marketplace-breadcrumbs"
              className="flex items-center justify-between flex-wrap gap-2 py-2 px-3 sm:px-4 bg-white rounded-xl border border-slate-200/80 shadow-2xs text-xs"
            >
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                {/* Home Anchor */}
                <button
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchQuery('');
                  }}
                  className="flex items-center gap-1 font-semibold text-slate-500 hover:text-[#0F2C59] transition cursor-pointer"
                >
                  <Home className="h-3.5 w-3.5" />
                  <span>Home</span>
                </button>

                <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />

                {/* Category Segment */}
                <button
                  onClick={() => setSearchQuery('')}
                  className={`font-bold transition cursor-pointer flex items-center gap-1 ${
                    selectedCategory === 'all'
                      ? 'text-[#0F2C59] hover:text-[#17468a]'
                      : 'text-[#0F2C59] hover:text-[#17468a]'
                  }`}
                >
                  <span>
                    {CATEGORIES.find((c) => c.id === selectedCategory)?.name || 'All Swaps'}
                  </span>
                </button>

                {/* Subcategory / Region Indicator */}
                {selectedCategory !== 'all' && (
                  <>
                    <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />
                    <span className="font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md text-[11px]">
                      Austin Metro & Remote
                    </span>
                  </>
                )}

                {/* Active Search Term Breadcrumb */}
                {searchQuery && (
                  <>
                    <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />
                    <span className="font-bold text-[#F97316] flex items-center gap-1">
                      <span>Search: &ldquo;{searchQuery}&rdquo;</span>
                      <button
                        onClick={() => setSearchQuery('')}
                        className="hover:text-red-500 p-0.5 rounded-full"
                        title="Clear search"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  </>
                )}
              </nav>

              {/* Breadcrumb Quick Stats & Reset Filter */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[#0F2C59] bg-blue-50/80 border border-blue-100 px-2.5 py-0.5 rounded-full">
                  {filteredItems.length} Available Swaps
                </span>
                {(selectedCategory !== 'all' || searchQuery) && (
                  <button
                    onClick={() => {
                      setSelectedCategory('all');
                      setSearchQuery('');
                    }}
                    className="text-[11px] font-semibold text-[#F97316] hover:text-orange-700 underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            {/* Feed Header / Filter Sort Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base md:text-lg font-extrabold text-[#0F2C59] tracking-tight">
                  {selectedCategory === 'all'
                    ? 'All Verified Marketplace Items'
                    : `${CATEGORIES.find((c) => c.id === selectedCategory)?.name} (${filteredItems.length})`}
                </h3>
                <span className="text-[11px] sm:text-xs text-slate-500 font-medium">
                  • {filteredItems.length} active
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-600 self-end sm:self-auto">
                <span className="font-semibold text-slate-500">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-white border border-slate-200 rounded-lg px-2 sm:px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-[#F97316] cursor-pointer"
                >
                  <option value="proximity">Proximity (Closest First)</option>
                  <option value="trust">Highest Owner Trust Score</option>
                  <option value="recent">Recently Listed</option>
                </select>
              </div>
            </div>

            {/* Empty State */}
            {filteredItems.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center space-y-3 shadow-xs">
                <Package className="h-10 w-10 sm:h-12 sm:w-12 text-slate-300 mx-auto" />
                <h4 className="text-sm sm:text-base font-bold text-slate-800">No items match your query</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Try clearing your search term or selecting a different category from the ribbon above.
                </p>
                <button
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchQuery('');
                  }}
                  className="bg-[#0F2C59] text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              /* Fluid Product Feed Grid */
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-4 lg:gap-5">
                {filteredItems.map((item) => {
                  const isWishlisted = savedWishlist.includes(item.id);

                  return (
                    <div
                      key={item.id}
                      id={`card-${item.id}`}
                      className="group bg-white rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs hover:shadow-lg hover:border-orange-300 transition duration-200 flex flex-col justify-between overflow-hidden"
                    >
                      {/* Card Image Frame */}
                      <div className="relative aspect-4/3 w-full bg-slate-100 overflow-hidden">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                        />

                        {/* Proximity Badge (Navy) */}
                        <div className="absolute top-2 left-2 bg-[#0F2C59]/90 backdrop-blur-xs text-white text-[9px] sm:text-[10px] font-bold px-2 py-0.5 sm:py-1 rounded-full shadow-md flex items-center gap-0.5 sm:gap-1">
                          <MapPin className="h-2.5 w-2.5 text-[#F97316]" />
                          <span className="truncate">{item.proximity}</span>
                        </div>

                        {/* Boosted Indicator */}
                        {item.isBoosted && (
                          <div className="absolute bottom-2 left-2 bg-[#F97316] text-white text-[8px] sm:text-[9px] font-black uppercase px-1.5 sm:px-2 py-0.5 rounded-md shadow-md flex items-center gap-0.5 sm:gap-1">
                            <Sparkles className="h-2.5 w-2.5" />
                            <span>Boosted</span>
                          </div>
                        )}

                        {/* Wishlist Heart Button */}
                        <button
                          onClick={(e) => toggleWishlist(item.id, e)}
                          className="absolute top-2 right-2 p-1 sm:p-1.5 rounded-full bg-white/90 backdrop-blur-xs text-slate-600 hover:text-rose-600 hover:bg-white shadow-md transition cursor-pointer"
                          title="Save to Wishlist Hooks"
                        >
                          <Heart
                            className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
                              isWishlisted ? 'fill-rose-500 text-rose-500' : ''
                            }`}
                          />
                        </button>
                      </div>

                      {/* Card Content & Meta */}
                      <div className="p-2.5 sm:p-3.5 flex-1 flex flex-col justify-between space-y-2 text-left">
                        <div className="space-y-1">
                          {/* Owner & Trust Rating */}
                          <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-slate-500">
                            <span className="font-semibold text-slate-700 truncate max-w-[90px] sm:max-w-[120px]">
                              {item.ownerName}
                            </span>
                            <div className="flex items-center gap-0.5 text-amber-600 font-bold shrink-0">
                              <Star className="h-2.5 w-2.5 sm:h-3 sm:w-3 fill-amber-400 text-amber-400" />
                              <span>{item.ownerTrustRating}</span>
                            </div>
                          </div>

                          {/* Title */}
                          <h4 className="font-bold text-slate-900 text-xs sm:text-sm line-clamp-2 leading-snug group-hover:text-[#0F2C59] transition">
                            {item.title}
                          </h4>
                        </div>

                        {/* Desired Trade / Swap Target */}
                        <div className="bg-slate-50 border border-slate-100 rounded-lg p-1.5 sm:p-2 text-[10px] sm:text-[11px] text-slate-600">
                          <span className="text-[9px] sm:text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
                            Trade For:
                          </span>
                          <p className="line-clamp-1 font-semibold text-slate-800">
                            {item.desiredTrade}
                          </p>
                        </div>

                        {/* Valuation Tier */}
                        <div className="pt-1 border-t border-slate-100">
                          <span className="text-[8px] sm:text-[9px] uppercase font-bold tracking-wider text-slate-400 block">
                            Value Tier:
                          </span>
                          <span
                            className={`inline-block font-extrabold text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 rounded-md border mt-0.5 truncate max-w-full ${item.tierColor}`}
                          >
                            {item.estimatedValueTier}
                          </span>
                        </div>

                        {/* Conversion-Focused Vibrant Orange Button */}
                        <button
                          id={`btn-swap-${item.id}`}
                          onClick={() => setSelectedSwapItem(item)}
                          className="w-full bg-[#F97316] hover:bg-orange-600 active:bg-orange-700 text-white font-extrabold text-[11px] sm:text-xs py-2 sm:py-2.5 rounded-xl shadow-xs hover:shadow-md transition duration-150 flex items-center justify-center gap-1 cursor-pointer mt-1"
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5" />
                          <span>Propose Swap</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* WISHLIST (HOOKS) TAB VIEW                            */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'wishlist' && (
          <div className="space-y-4">
            <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs text-left">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                <Heart className="h-5 w-5 sm:h-6 sm:w-6 text-rose-500 fill-rose-500" />
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">Your Barter Wishlist Hooks</h3>
                  <p className="text-xs text-slate-500">
                    Items you are tracking. The AI Engine alerts you instantly when circular 2-way or 3-way swap cycles unlock.
                  </p>
                </div>
              </div>

              {items.filter((i) => savedWishlist.includes(i.id)).length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <Heart className="h-10 w-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-700">No wishlist hooks added yet</p>
                  <p className="text-xs text-slate-500">Tap the heart icon on any marketplace item to start receiving loop alerts.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 mt-4">
                  {items
                    .filter((i) => savedWishlist.includes(i.id))
                    .map((item) => (
                      <div
                        key={item.id}
                        className="flex gap-3 sm:gap-4 p-3 bg-slate-50 rounded-xl border border-slate-200 items-center justify-between"
                      >
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg object-cover shrink-0"
                        />
                        <div className="flex-1 text-left min-w-0">
                          <span className="text-[9px] sm:text-[10px] font-bold text-[#F97316] uppercase">
                            {item.category}
                          </span>
                          <h4 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                            {item.title}
                          </h4>
                          <div className="text-[11px] text-slate-500 truncate">{item.estimatedValueTier}</div>
                        </div>
                        <button
                          onClick={() => setSelectedSwapItem(item)}
                          className="bg-[#F97316] text-white px-3 py-1.5 sm:py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                        >
                          Propose
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* MESSAGES & TRADE OFFERS TAB VIEW                     */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'messages' && (
          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs text-left space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <MessageSquare className="h-5 w-5 sm:h-6 sm:w-6 text-[#0F2C59]" />
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">Active Trade Messages & Escrows</h3>
                  <p className="text-xs text-slate-500">3 Verified Swap Proposals in Progress</p>
                </div>
              </div>
              <span className="bg-emerald-100 text-emerald-800 text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 py-1 rounded-full shrink-0">
                All Escrows Active
              </span>
            </div>

            <div className="space-y-3">
              <div className="p-3 sm:p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80"
                    className="h-10 w-10 rounded-full object-cover shrink-0"
                    alt="Trader"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-900 text-xs sm:text-sm">Marcus Vance</h4>
                      <span className="text-[9px] sm:text-[10px] bg-orange-100 text-orange-800 px-1.5 py-0.2 rounded font-bold">
                        3-Way Loop Match
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-1">
                      &quot;Digital contract for the Mac Studio swap is ready for your signature.&quot;
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {}}
                  className="bg-[#0F2C59] text-white px-4 py-1.5 rounded-lg text-xs font-bold shrink-0 self-end sm:self-auto cursor-pointer"
                >
                  Review Contract
                </button>
              </div>

              <div className="p-3 sm:p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=100&q=80"
                    className="h-10 w-10 rounded-full object-cover shrink-0"
                    alt="Trader"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-900 text-xs sm:text-sm">Sophia Lin</h4>
                      <span className="text-[9px] sm:text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-bold">
                        Direct Offer
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-1">
                      &quot;I accepted your proposal for the Rolex Submariner exchange!&quot;
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {}}
                  className="bg-[#F97316] text-white px-4 py-1.5 rounded-lg text-xs font-bold shrink-0 self-end sm:self-auto cursor-pointer"
                >
                  View Delivery
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---------------------------------------------------- */}
        {/* ACCOUNT PROFILE TAB VIEW                             */}
        {/* ---------------------------------------------------- */}
        {activeTab === 'profile' && (
          <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs text-left space-y-4 sm:space-y-6">
            <div className="flex items-center gap-3 sm:gap-4 pb-4 border-b border-slate-100">
              <div className="relative">
                <img
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=80"
                  className="h-14 w-14 sm:h-16 sm:w-16 rounded-full object-cover border-2 border-[#0F2C59]"
                  alt="Profile"
                />
                <div className="absolute -bottom-1 -right-1 bg-[#F97316] text-white rounded-full p-1 ring-2 ring-white">
                  <Check className="h-2.5 w-2.5 sm:h-3 sm:w-3 stroke-[3]" />
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900">Alex Mercer</h3>
                  <span className="bg-orange-50 text-orange-700 border border-orange-200 text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-full">
                    Gold Verified Trader
                  </span>
                </div>
                <p className="text-xs text-slate-500">Member since February 2024 • Austin, Texas</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
              <div className="p-3 sm:p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] sm:text-xs text-slate-500">Trust Rating</span>
                <div className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-1 mt-0.5">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span>4.98 / 5.0</span>
                </div>
              </div>

              <div className="p-3 sm:p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] sm:text-xs text-slate-500">Completed Swaps</span>
                <div className="text-lg sm:text-xl font-extrabold text-[#0F2C59] mt-0.5">24 Trades</div>
              </div>

              <div className="p-3 sm:p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] sm:text-xs text-slate-500">Active Listings</span>
                <div className="text-lg sm:text-xl font-extrabold text-[#F97316] mt-0.5">3 Items</div>
              </div>

              <div className="p-3 sm:p-4 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-[10px] sm:text-xs text-slate-500">Escrow Security</span>
                <div className="text-lg sm:text-xl font-extrabold text-emerald-600 mt-0.5">100% Verified</div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* ---------------------------------------------------- */}
      {/* 5. MOBILE-ONLY BOTTOM STICKY NAVIGATION BAR          */}
      {/* Hidden on desktop (>= 768px / md:hidden)             */}
      {/* ---------------------------------------------------- */}
      <nav
        id="barterx-bottom-nav"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 py-1.5 px-3 shadow-lg block md:hidden"
      >
        <div className="max-w-md mx-auto flex items-center justify-between">
          {/* Home Tab */}
          <button
            id="tab-home"
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center gap-0.5 transition cursor-pointer ${
              activeTab === 'home' ? 'text-[#0F2C59] font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Home className="h-5 w-5" />
            <span className="text-[9px]">Home</span>
          </button>

          {/* Wishlist Tab */}
          <button
            id="tab-wishlist"
            onClick={() => setActiveTab('wishlist')}
            className={`flex flex-col items-center gap-0.5 transition relative cursor-pointer ${
              activeTab === 'wishlist' ? 'text-[#0F2C59] font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Heart className="h-5 w-5" />
            {savedWishlist.length > 0 && (
              <span className="absolute -top-1 right-1 h-2 w-2 rounded-full bg-rose-500"></span>
            )}
            <span className="text-[9px]">Hooks ({savedWishlist.length})</span>
          </button>

          {/* Post Item Center FAB (Aggressive Orange) */}
          <button
            id="tab-post-fab"
            onClick={() => setIsPostItemOpen(true)}
            className="flex flex-col items-center justify-center -mt-4 group cursor-pointer"
          >
            <div className="h-11 w-11 rounded-full bg-[#F97316] group-hover:bg-orange-600 text-white flex items-center justify-center shadow-lg transform group-hover:scale-105 transition">
              <PlusCircle className="h-5 w-5 stroke-[2.5]" />
            </div>
            <span className="text-[9px] font-bold text-[#F97316] mt-0.5">Post</span>
          </button>

          {/* Messages Tab */}
          <button
            id="tab-messages"
            onClick={() => setActiveTab('messages')}
            className={`flex flex-col items-center gap-0.5 transition relative cursor-pointer ${
              activeTab === 'messages' ? 'text-[#0F2C59] font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <MessageSquare className="h-5 w-5" />
            {notificationCount > 0 && (
              <span className="absolute -top-1 right-1 bg-[#F97316] text-white text-[8px] font-black h-3.5 w-3.5 rounded-full flex items-center justify-center">
                {notificationCount}
              </span>
            )}
            <span className="text-[9px]">Messages</span>
          </button>

          {/* Account Profile Tab */}
          <button
            id="tab-profile"
            onClick={() => setActiveTab('profile')}
            className={`flex flex-col items-center gap-0.5 transition cursor-pointer ${
              activeTab === 'profile' ? 'text-[#0F2C59] font-bold' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <User className="h-5 w-5" />
            <span className="text-[9px]">Profile</span>
          </button>
        </div>
      </nav>

      {/* ---------------------------------------------------- */}
      {/* 6. MODAL: PROPOSE SWAP POPUP                         */}
      {/* ---------------------------------------------------- */}
      {selectedSwapItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-slate-200 text-left relative animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setSelectedSwapItem(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            {proposalSentSuccess ? (
              <div className="py-6 sm:py-8 text-center space-y-3">
                <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto animate-bounce">
                  <CheckCircle2 className="h-7 w-7 sm:h-8 sm:w-8" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                  Swap Proposal Dispatched!
                </h3>
                <p className="text-xs text-slate-600 max-w-xs mx-auto">
                  A digital escrow draft has been initialized with {selectedSwapItem.ownerName}. You will receive a notification upon acceptance.
                </p>
              </div>
            ) : (
              <form onSubmit={handleProposeSwap} className="space-y-3.5 sm:space-y-4">
                <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                  <img
                    src={selectedSwapItem.image}
                    alt={selectedSwapItem.title}
                    className="h-12 w-12 sm:h-14 sm:w-14 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-[9px] sm:text-[10px] uppercase font-bold text-[#F97316]">
                      Target Swap
                    </span>
                    <h3 className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                      {selectedSwapItem.title}
                    </h3>
                    <div className="text-[11px] text-slate-500 truncate">
                      Tier: {selectedSwapItem.estimatedValueTier}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">
                    What item from your vault are you offering?
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2021 MacBook Pro M1 Max or Yamaha Drum Kit"
                    value={myOfferedItemTitle}
                    onChange={(e) => setMyOfferedItemTitle(e.target.value)}
                    className="w-full text-xs p-2.5 sm:p-3 rounded-xl border border-slate-300 focus:border-[#F97316] focus:ring-1 focus:ring-[#F97316] focus:outline-hidden"
                  />
                </div>

                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-[#0F2C59] shrink-0" />
                    <span>BarterX Zero-Risk Escrow Guarantee</span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-blue-800">
                    No items are handed over until both parties digitally sign the contract and courier tracking is confirmed.
                  </p>
                </div>

                <div className="flex gap-2 sm:gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedSwapItem(null)}
                    className="w-1/3 py-2 sm:py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-2/3 py-2 sm:py-2.5 rounded-xl bg-[#F97316] hover:bg-orange-600 text-white text-xs font-extrabold shadow-md flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>Send Escrow Proposal</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* 7. MODAL: POST NEW ITEM                              */}
      {/* ---------------------------------------------------- */}
      {isPostItemOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl border border-slate-200 text-left relative animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setIsPostItemOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-700 bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            {postSuccess ? (
              <div className="py-6 sm:py-8 text-center space-y-3">
                <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <Check className="h-7 w-7 sm:h-8 sm:w-8 stroke-[3]" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                  Item Published to BarterX Feed!
                </h3>
                <p className="text-xs text-slate-600">
                  Your listing is now live across the network and indexing for automated trade loops.
                </p>
              </div>
            ) : (
              <form onSubmit={handleCreateListing} className="space-y-3 sm:space-y-4">
                <div className="pb-2 border-b border-slate-100">
                  <h3 className="text-base sm:text-lg font-bold text-[#0F2C59]">Post Item for Barter Swap</h3>
                  <p className="text-xs text-slate-500">
                    List anything from luxury cars and tech to services with zero listing fees.
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Item Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2022 Ducati Monster Plus (Low Miles)"
                    value={newItemTitle}
                    onChange={(e) => setNewItemTitle(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:border-[#F97316] focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Category</label>
                    <select
                      value={newItemCategory}
                      onChange={(e) => setNewItemCategory(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white cursor-pointer"
                    >
                      <option value="vehicles">🚗 Vehicles</option>
                      <option value="tech">📱 Tech & Gadgets</option>
                      <option value="property">🏡 Real Estate</option>
                      <option value="fashion">👕 Fashion & Luxury</option>
                      <option value="services">🛠️ Pro Services</option>
                      <option value="instruments">🎸 Instruments</option>
                      <option value="art">🎨 Art & Antiques</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Estimated Value Tier</label>
                    <select
                      value={newItemTier}
                      onChange={(e) => setNewItemTier(e.target.value)}
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white cursor-pointer"
                    >
                      <option>Car/Vehicle ($10k-$50k)</option>
                      <option>High Tech Pro ($2k-$6k)</option>
                      <option>Real Estate / Land ($50k+)</option>
                      <option>Luxury Fashion/Watches ($5k-$20k)</option>
                      <option>Mid Tier ($500-$2,000)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">What are you hoping to get in exchange?</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Electric SUV, Camera Gear, or Gold Bullion"
                    value={newItemTradeFor}
                    onChange={(e) => setNewItemTradeFor(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:border-[#F97316] focus:outline-hidden"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Description & Condition</label>
                  <textarea
                    rows={2}
                    placeholder="Describe condition, accessories included, and maintenance history..."
                    value={newItemDesc}
                    onChange={(e) => setNewItemDesc(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:border-[#F97316] focus:outline-hidden"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 sm:py-3 rounded-xl bg-[#F97316] hover:bg-orange-600 text-white font-extrabold text-xs shadow-md transition cursor-pointer"
                >
                  Publish Free Barter Listing
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BarterMarketplace;
