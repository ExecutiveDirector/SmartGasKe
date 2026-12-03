// ============================================================
// FILE: src/pages/index.tsx
// AquaGas — Premium Homepage with Vendor Outlets
// ============================================================

import { useState, useEffect, useRef, useCallback } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { Outlet, Product } from '@/lib/types';
import VendorCard from '@/components/VendorCard';
import ProductCard from '@/components/ProductCard';
import OutletTile from '@/components/OutletTile';
import { toOutletSummaries, OutletSummary } from '@/lib/utils/nearbyOutlets';
import {
  ShoppingBag,
  MapPin,
  TrendingUp,
  Award,
  ArrowRight,
  Zap,
  Shield,
  Clock,
  ChevronDown,
  Star,
  Flame,
  Store,
  ChevronRight,
  Package,
  RefreshCw,
  Wrench, UtensilsCrossed,
} from 'lucide-react';

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'https://aquagas-backend.onrender.com/api/v1';

interface Vendor {
  vendor_id: number;
  business_name: string;
  business_email: string;
  business_phone: string;
  is_active: boolean;
  is_featured: boolean;
  rating: number;
  total_reviews: number;
  vendor_outlets?: VendorOutlet[];
}

interface VendorOutlet {
  outlet_id: number;
  outlet_name: string;
  outlet_code: string;
  latitude: number;
  longitude: number;
  address_line_1: string;
  city: string;
  county: string;
}

export default function Home() {
  const [vendors, setVendors] = useState<Outlet[]>([]);
  const [outlets, setOutlets] = useState<OutletSummary[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [outletsLoading, setOutletsLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [heroVisible, setHeroVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'outlets' | 'vendors'>('outlets');
  const heroRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setHeroVisible(true), 80);
    getUserLocation();
    fetchData();
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (userLocation) {
      fetchData();
      fetchOutlets();
    }
  }, [userLocation]);

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => setUserLocation({ lat: -1.2921, lng: 36.8219 })
      );
    } else {
      setUserLocation({ lat: -1.2921, lng: 36.8219 });
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [vRes, pRes] = await Promise.all([
        fetch(`${API_URL}/vendors?page=1&limit=100`),
        fetch(`${API_URL}/products/featured?limit=8`),
      ]);
      if (vRes.ok) {
        const vData: Vendor[] = await vRes.json();
        const transformed = transformVendors(vData);
        setVendors(transformed);
      }
      if (pRes.ok) {
        const pData = await pRes.json();
        const prods = Array.isArray(pData) ? pData : pData.products || [];
        setFeaturedProducts(prods.slice(0, 8));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  // ── Every outlet with stock, nearest first ───────────────────
  const fetchOutlets = async () => {
    if (!userLocation) return;
    setOutletsLoading(true);
    try {
      // The radius is larger than any distance on Earth, so no outlet is left out
      const res = await fetch(
        `${API_URL}/products/nearby?lat=${userLocation.lat}&lng=${userLocation.lng}&radius=25000`
      );
      if (res.ok) setOutlets(toOutletSummaries(await res.json()));
    } catch (err) {
      console.error('Failed to load outlets', err);
    } finally {
      setOutletsLoading(false);
    }
  };

  const transformVendors = (data: Vendor[]): Outlet[] =>
    data.flatMap((vendor) => {
      if (vendor.vendor_outlets?.length) {
        return vendor.vendor_outlets
          .map((outlet) => ({
            id: outlet.outlet_id.toString(),
            outlet_id: outlet.outlet_id,
            name: outlet.outlet_name,
            outlet_name: outlet.outlet_name,
            vendor: vendor.business_name,
            vendor_name: vendor.business_name,
            vendor_id: vendor.vendor_id,
            address: `${outlet.address_line_1}, ${outlet.city}`,
            distance: userLocation
              ? Math.round(
                  calculateDistance(userLocation.lat, userLocation.lng, outlet.latitude, outlet.longitude) * 10
                ) / 10
              : 0,
            rating: vendor.rating || 0,
            reviews: vendor.total_reviews || 0,
            phone: vendor.business_phone,
            contact_phone: vendor.business_phone,
            featured: vendor.is_featured,
            is_active: vendor.is_active,
            latitude: outlet.latitude,
            longitude: outlet.longitude,
            city: outlet.city,
            county: outlet.county,
          }))
          .sort((a, b) => a.distance - b.distance);
      }
      return [
        {
          id: vendor.vendor_id.toString(),
          vendor_id: vendor.vendor_id,
          name: vendor.business_name,
          vendor: vendor.business_name,
          vendor_name: vendor.business_name,
          address: 'Multiple locations',
          distance: 0,
          rating: vendor.rating || 0,
          reviews: vendor.total_reviews || 0,
          phone: vendor.business_phone,
          contact_phone: vendor.business_phone,
          featured: vendor.is_featured,
          is_active: vendor.is_active,
          latitude: 0,
          longitude: 0,
        },
      ];
    });

  const getOutletForProduct = (product: any): Outlet | null => {
    if (product.outlet_name || product.vendor_name) {
      return (
        vendors.find((v) => v.name === product.outlet_name || v.vendor === product.vendor_name) ||
        createFallbackOutlet(product)
      );
    }
    return vendors.length > 0 ? vendors[0] : createFallbackOutlet(product);
  };

  const createFallbackOutlet = (product: any): Outlet => ({
    id: product.outlet_id?.toString() || 'default',
    name: product.outlet_name || 'AquaGas Outlet',
    vendor: product.vendor_name || 'AquaGas',
    rating: 4.0,
    reviews: 0,
    address: 'Multiple locations',
    phone: '',
    featured: false,
    is_active: true,
  });

  return (
    <>
      <Head>
        <title>AquaGas — Fast Gas Delivery in Kenya</title>
        <meta
          name="description"
          content="AquaGas delivers cooking gas cylinders quickly and reliably across Nairobi and surrounding areas."
        />
        <link rel="canonical" href="https://aquagas.co.ke/" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Organization',
            name: 'AquaGas',
            url: 'https://aquagas.co.ke',
            logo: 'https://aquagas.co.ke/logo512.png',
            areaServed: 'KE',
            description: 'LPG cylinder refills, new cylinders and kitchen essentials delivered from trusted outlets in Kenya.',
          }) }}
        />
        <link rel="icon" href="/favicon.ico" />
        <meta property="og:title" content="AquaGas — Fast Gas Delivery in Kenya" />
        <meta property="og:description" content="AquaGas delivers cooking gas cylinders quickly and reliably." />
        <meta property="og:image" content="/images/banners/hero-banner.jpg" />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://aquagas.co.ke/" />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>

      <style dangerouslySetInnerHTML={{ __html: `
        :root {
          --emerald: #10b981;
          --emerald-dark: #059669;
          --emerald-glow: rgba(16,185,129,0.25);
          --blue: #3b82f6;
          --blue-dark: #2563eb;
          --blue-glow: rgba(59,130,246,0.22);
          --ink: #020d18;
          --ink-2: #071524;
          --surface: #0b1e2e;
          --surface-2: #0f2133;
          --border: rgba(255,255,255,0.07);
          --text: #f0f6ff;
          --text-muted: #7a9ab8;
          --font-display: 'Playfair Display', Georgia, serif;
          --font-body: 'Outfit', system-ui, sans-serif;
        }

        * { box-sizing: border-box; }

        body {
          font-family: var(--font-body);
          background: var(--ink);
          color: var(--text);
          margin: 0;
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(32px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50%       { transform: translateY(-8px); }
        }
        @keyframes shimmer {
          0%   { background-position: -400px 0; }
          100% { background-position: 400px 0; }
        }
        @keyframes orb-drift {
          0%, 100% { transform: translate(0,0) scale(1); }
          33%       { transform: translate(40px,-30px) scale(1.08); }
          66%       { transform: translate(-25px,20px) scale(0.95); }
        }
        @keyframes scroll-bounce {
          0%,100% { transform: translateY(0); opacity:1; }
          50%      { transform: translateY(6px); opacity:.4; }
        }

        .hero-visible .hero-line-1 { animation: fadeUp .7s ease both; }
        .hero-visible .hero-line-2 { animation: fadeUp .7s .15s ease both; }
        .hero-visible .hero-line-3 { animation: fadeUp .7s .3s ease both; }
        .hero-visible .hero-ctas   { animation: fadeUp .7s .45s ease both; }
        .hero-visible .hero-badge  { animation: fadeIn .6s .6s ease both; }

        .stat-card:hover { transform: translateY(-4px); box-shadow: 0 20px 48px rgba(0,0,0,.4); }
        .stat-card { transition: transform .25s ease, box-shadow .25s ease; }

        .vendor-card-wrap:hover { transform: translateY(-4px); }
        .vendor-card-wrap { transition: transform .2s ease; }

        .product-card-wrap:hover { transform: translateY(-4px); }
        .product-card-wrap { transition: transform .2s ease; }

        .btn-glow-green {
          background: linear-gradient(135deg,#10b981,#059669);
          box-shadow: 0 0 0 0 var(--emerald-glow);
          transition: box-shadow .25s ease, transform .2s ease;
        }
        .btn-glow-green:hover {
          box-shadow: 0 6px 32px var(--emerald-glow);
          transform: translateY(-2px);
        }

        .btn-glow-blue {
          background: linear-gradient(135deg,#3b82f6,#2563eb);
          box-shadow: 0 0 0 0 var(--blue-glow);
          transition: box-shadow .25s ease, transform .2s ease;
        }
        .btn-glow-blue:hover {
          box-shadow: 0 6px 32px var(--blue-glow);
          transform: translateY(-2px);
        }

        .skeleton {
          background: linear-gradient(90deg, #0f2133 25%, #183044 50%, #0f2133 75%);
          background-size: 400px 100%;
          animation: shimmer 1.4s infinite;
          border-radius: 12px;
        }

        .orb { animation: orb-drift 12s ease-in-out infinite; }
        .orb-2 { animation: orb-drift 16s ease-in-out infinite reverse; }
        .float-icon { animation: float 3s ease-in-out infinite; }

        /* ── Tab styles ─────────────────────────────────── */
        .tab-active {
          color: #f0f6ff;
          border-bottom: 2px solid #10b981;
        }
        .tab-inactive {
          color: #7a9ab8;
          border-bottom: 2px solid transparent;
        }
        .tab-inactive:hover { color: #a8c4d8; }

        /* ── Outlet section on dark bg ───────────────────── */
        .outlet-section-dark .bg-white {
          background: var(--surface-2) !important;
          border-color: rgba(255,255,255,0.08) !important;
        }
        .outlet-section-dark .text-slate-800,
        .outlet-section-dark .text-slate-700 {
          color: #e2ecf7 !important;
        }
        .outlet-section-dark .text-slate-400,
        .outlet-section-dark .text-slate-500 {
          color: #5a7a94 !important;
        }
        .outlet-section-dark .bg-slate-50,
        .outlet-section-dark .bg-slate-100 {
          background: rgba(255,255,255,0.04) !important;
        }
        .outlet-section-dark .border-slate-100 {
          border-color: rgba(255,255,255,0.06) !important;
        }

        .ag-secondary-cta{transition:background .2s ease,border-color .2s ease,transform .2s ease}.ag-secondary-cta:hover{background:rgba(255,255,255,.09)!important;border-color:rgba(52,211,153,.45)!important;transform:translateY(-2px)}
        .ag-delivery-card{position:relative;z-index:2;width:min(100%,470px);padding:17px;border:1px solid rgba(167,243,208,.2);border-radius:26px;background:linear-gradient(145deg,rgba(13,43,54,.97),rgba(5,24,37,.98));box-shadow:0 32px 90px rgba(0,0,0,.38),inset 0 1px 0 rgba(255,255,255,.07);transform:none;overflow:visible}
        .ag-card-top{display:flex;align-items:center;gap:9px;color:#b8d0d2;font-size:10px;font-weight:800;letter-spacing:.14em;padding:2px 4px 13px}.ag-live-dot{width:7px;height:7px;border-radius:50%;background:#34d399;box-shadow:0 0 12px #34d399}.ag-card-menu{margin-left:auto;letter-spacing:3px;color:#5f8092}
        .ag-photo-stage{position:relative;height:315px;border-radius:17px;overflow:hidden;background:#e8eeeb}.ag-gas-photo{display:block;width:100%;height:100%;object-fit:cover;object-position:center 48%}.ag-photo-shade{position:absolute;inset:55% 0 0;background:linear-gradient(180deg,transparent,rgba(4,20,29,.34));pointer-events:none}
        .ag-floating-check,.ag-floating-time{position:absolute;z-index:2;display:flex;align-items:center;gap:8px;padding:11px 14px;border:1px solid rgba(167,243,208,.2);border-radius:13px;background:rgba(7,29,43,.94);color:#e8fff5;font-size:11px;font-weight:700;box-shadow:0 12px 30px rgba(0,0,0,.25)}.ag-floating-check{left:12px;top:12px}.ag-floating-time{right:12px;bottom:12px}.ag-floating-check svg,.ag-floating-time svg{color:#34d399}
        .ag-card-bottom{display:flex;align-items:center;justify-content:space-between;padding:15px 2px 2px;color:#effcf7}.ag-card-bottom div{display:flex;flex-direction:column;gap:4px}.ag-card-bottom strong{font-size:14px}.ag-card-bottom span{color:#8ba9b8;font-size:11px}.ag-card-arrow{display:flex;width:38px;height:38px;align-items:center;justify-content:center;border-radius:12px;background:#10b981;color:white!important}
        .ag-art-glow{position:absolute;width:340px;height:340px;border-radius:50%;background:radial-gradient(circle,rgba(16,185,129,.23),rgba(16,185,129,0) 68%);filter:blur(8px)}.ag-orbit{position:absolute;border:1px solid rgba(52,211,153,.14);border-radius:50%;pointer-events:none}.ag-orbit-one{width:440px;height:440px}.ag-orbit-two{width:520px;height:520px;border-color:rgba(96,165,250,.10)}
        nav.sticky{background:rgba(3,20,31,.94)!important;border-color:rgba(148,163,184,.14)!important;box-shadow:0 8px 30px rgba(0,0,0,.18)!important}nav.sticky a{color:#d9e8ef}nav.sticky a[aria-current="page"]{background:rgba(16,185,129,.14)!important;color:#6ee7b7!important}
        @media(max-width:850px){.ag-hero-grid{grid-template-columns:1fr!important;gap:12px!important;padding:66px 22px 90px!important}.ag-hero-copy{text-align:center!important}.ag-hero-copy .hero-line-3{margin-left:auto!important;margin-right:auto!important}.ag-hero-copy .hero-ctas,.ag-hero-proof,.ag-hero-stats{justify-content:center!important}.ag-hero-art{min-height:390px!important}.ag-delivery-card{width:min(100%,420px)}.ag-floating-check{left:-10px}.ag-floating-time{right:-10px}}
        @media(max-width:480px){.ag-hero-grid{padding-left:18px!important;padding-right:18px!important}.ag-hero-art{min-height:350px!important}.ag-delivery-card{padding:13px;border-radius:22px}.ag-photo-stage{height:260px}.ag-orbit-one{width:340px;height:340px}.ag-orbit-two{width:390px;height:390px}.ag-floating-check,.ag-floating-time{font-size:10px;padding:9px 10px}.ag-hero-proof{gap:12px!important}}

        /* Reference-led AquaGas storefront hero */
        .ag-home-shell{background:#f7f8f2!important;color:#172b23!important}
        .ag-home-hero{min-height:0!important;background:linear-gradient(115deg,#102e27 0%,#174b37 58%,#28794b 100%)!important}
        .ag-home-hero .ag-hero-grid{max-width:1320px!important;grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr)!important;gap:26px!important;padding:64px 38px 76px!important}
        .ag-home-hero .hero-line-1,.ag-home-hero .hero-line-2{font-family:'Outfit',system-ui,sans-serif!important;font-size:clamp(42px,5vw,68px)!important;letter-spacing:-.055em!important;line-height:1.02!important}
        .ag-home-hero .hero-line-2 span{background-image:linear-gradient(100deg,#d9f99d,#a3e635)!important}
        .ag-home-hero .hero-line-3{color:#d1e5d8!important;max-width:500px!important}
        .ag-home-hero .hero-badge{background:rgba(225,255,235,.1)!important;border-color:rgba(225,255,235,.18)!important}
        .ag-home-hero .ag-hero-proof span{color:#d3e6d8!important}
        .ag-home-hero .ag-hero-stats p:first-child{font-family:'Outfit',sans-serif!important}
        .ag-home-hero .ag-delivery-card{width:100%!important;max-width:600px!important;padding:0!important;border:0!important;border-radius:26px!important;background:transparent!important;box-shadow:0 26px 70px rgba(0,0,0,.24)!important;overflow:hidden!important}
        .ag-home-hero .ag-card-top,.ag-home-hero .ag-card-bottom{display:none!important}
        .ag-home-hero .ag-photo-stage{height:clamp(340px,42vw,540px)!important;border-radius:26px!important;background:#dfe9df!important}
        .ag-home-hero .ag-gas-photo{object-fit:cover!important;object-position:center!important}
        .ag-home-hero .ag-photo-shade{display:none!important}
        .ag-home-hero .ag-floating-check,.ag-home-hero .ag-floating-time{background:rgba(13,54,38,.92)!important}
        .ag-home-hero .ag-art-glow{background:radial-gradient(circle,rgba(186,230,120,.25),transparent 68%)!important}
        .ag-home-hero .ag-orbit{border-color:rgba(221,255,226,.13)!important}
        .ag-home-hero .btn-glow-green{background:linear-gradient(135deg,#b8df58,#78bd35)!important;color:#173b28!important;box-shadow:0 12px 28px rgba(139,195,74,.22)!important}
        .ag-home-hero .ag-secondary-cta{border-color:rgba(255,255,255,.3)!important;color:#f2fff5!important}
        @media(max-width:850px){
          .ag-home-hero{min-height:0!important}
          .ag-home-hero .ag-hero-grid{grid-template-columns:1fr!important;padding:48px 22px 58px!important;gap:30px!important}
          .ag-home-hero .ag-hero-copy{text-align:left!important}
          .ag-home-hero .ag-hero-copy .hero-line-3{margin-left:0!important}
          .ag-home-hero .ag-hero-copy .hero-ctas,.ag-home-hero .ag-hero-proof,.ag-home-hero .ag-hero-stats{justify-content:flex-start!important}
          .ag-home-hero .ag-hero-art{min-height:0!important;padding:0 4px!important}
          .ag-home-hero .ag-delivery-card{max-width:100%!important}
          .ag-home-hero .ag-photo-stage{height:clamp(300px,78vw,460px)!important}
          .ag-home-hero .ag-floating-check{left:10px!important}
          .ag-home-hero .ag-floating-time{right:10px!important}
        }
        @media(max-width:480px){
          .ag-home-hero .ag-hero-grid{padding:38px 18px 48px!important}
          .ag-home-hero .hero-line-1,.ag-home-hero .hero-line-2{font-size:clamp(39px,11vw,54px)!important}
          .ag-home-hero .ag-photo-stage{height:300px!important}
          .ag-home-hero .ag-hero-stats{gap:20px!important}
          .ag-home-hero .ag-floating-check,.ag-home-hero .ag-floating-time{font-size:10px!important;padding:9px 10px!important}
        }
        .ag-home-shell .ag-home-statband{background:#f7f8f2!important;border-color:#e4ebe2!important}
        .ag-home-shell .ag-home-statband .stat-card{background:#fff!important;border:1px solid #e3ebe2!important;box-shadow:0 8px 24px rgba(16,52,36,.05)}
        .ag-home-shell .ag-home-statband .stat-card p:first-child{color:#123d30!important}
        .ag-home-shell .ag-home-statband .stat-card p:last-child{color:#6c7c73!important}
        .ag-home-shell .ag-home-content{background:#f7f8f2!important}
        .ag-home-shell .ag-home-tabs{border-bottom-color:#dbe5dc!important}
        .ag-home-shell .ag-home-tabs .tab-inactive{color:#4d6358!important}
        .ag-home-shell .ag-home-tabs .tab-active{color:#0b6b46!important;border-bottom:2px solid #10b981!important}
        .ag-home-shell .ag-home-content h2{color:#173d2e!important}
        .ag-home-shell .ag-home-content p{color:#6c7c73!important}

        /* Scrollbar hide */
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      ` }} />

      <div className="ag-home-shell" style={{ minHeight: '100vh', background: 'var(--ink)', fontFamily: 'var(--font-body)' }}>

        {/* ═══════════════════════════════════════════════
            CINEMATIC HERO
        ═══════════════════════════════════════════════ */}
        <section
          ref={heroRef}
          className={`ag-home-hero ${heroVisible ? 'hero-visible' : ''}`}
          style={{
            position: 'relative',
            minHeight: '92vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            background: 'linear-gradient(160deg, #020d18 0%, #041a2e 45%, #031a0e 100%)',
          }}
        >
          <div className="orb" style={{ position: 'absolute', top: '10%', right: '15%', width: 480, height: 480, background: 'radial-gradient(circle, rgba(16,185,129,0.13) 0%, transparent 70%)', borderRadius: '50%', pointerEvents: 'none' }} />
          <div className="orb-2" style={{ position: 'absolute', bottom: '15%', left: '10%', width: 360, height: 360, background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)', borderRadius: '50%', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: 'linear-gradient(rgba(16,185,129,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(16,185,129,0.03) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
          <div style={{ position: 'absolute', top: 0, right: '30%', width: 1, height: '100%', background: 'linear-gradient(to bottom, transparent, rgba(16,185,129,0.15), transparent)', pointerEvents: 'none' }} />

          <div className="ag-hero-grid" style={{ position:'relative',zIndex:1,width:'100%',maxWidth:1180,padding:'72px 28px 96px',margin:'0 auto',display:'grid',gridTemplateColumns:'minmax(0,1.08fr) minmax(300px,.92fr)',alignItems:'center',gap:56 }}>
            <div className="ag-hero-copy" style={{textAlign:'left'}}>
              <div className="hero-badge" style={{opacity:0,display:'inline-flex',alignItems:'center',gap:8,background:'rgba(16,185,129,.1)',border:'1px solid rgba(16,185,129,.25)',borderRadius:100,padding:'7px 16px',marginBottom:26}}>
                <span style={{width:7,height:7,background:'#10b981',borderRadius:'50%',display:'inline-block',boxShadow:'0 0 8px #10b981'}} />
                <span style={{color:'#6ee7b7',fontSize:12,fontWeight:700,letterSpacing:'.1em',textTransform:'uppercase'}}>Fast delivery · Nairobi & beyond</span>
              </div>
              <h1 className="hero-line-1" style={{opacity:0,fontFamily:'var(--font-display)',fontSize:'clamp(42px,5.8vw,76px)',fontWeight:900,lineHeight:1.02,color:'#f0f6ff',margin:'0 0 6px',letterSpacing:'-.04em'}}>Gas delivered.</h1>
              <h1 className="hero-line-2" style={{opacity:0,fontFamily:'var(--font-display)',fontSize:'clamp(42px,5.8vw,76px)',fontWeight:900,lineHeight:1.02,margin:'0 0 24px',letterSpacing:'-.04em'}}>
                <span style={{WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text',backgroundImage:'linear-gradient(110deg,#34d399 0%,#10b981 55%,#60a5fa 100%)'}}>Life made easier.</span>
              </h1>
              <p className="hero-line-3" style={{opacity:0,fontSize:'clamp(16px,1.7vw,19px)',color:'#a7bfd0',lineHeight:1.75,maxWidth:540,margin:'0 0 34px',fontWeight:400}}>Order LPG cylinders and everyday kitchen essentials from trusted outlets near you. Simple ordering, clear prices and convenient doorstep delivery.</p>
              <div className="hero-ctas" style={{opacity:0,display:'flex',gap:12,justifyContent:'flex-start',flexWrap:'wrap'}}>
                <Link href="/shop" className="btn-glow-green" style={{display:'inline-flex',alignItems:'center',gap:10,color:'#fff',padding:'15px 25px',borderRadius:13,fontWeight:700,fontSize:15,textDecoration:'none'}}><Flame size={18}/> Shop gas & essentials <ArrowRight size={16}/></Link>
                <Link href="/shop" className="ag-secondary-cta" style={{display:'inline-flex',alignItems:'center',gap:10,color:'#d7e7f1',padding:'14px 22px',borderRadius:13,fontWeight:600,fontSize:15,textDecoration:'none',border:'1px solid rgba(148,163,184,.28)',background:'rgba(255,255,255,.035)'}}><MapPin size={17}/> Find an outlet</Link>
              </div>
              <div className="ag-hero-proof" style={{display:'flex',alignItems:'center',gap:22,marginTop:34,flexWrap:'wrap'}}>
                <span style={{color:'#9fb6c8',fontSize:13,display:'inline-flex',alignItems:'center',gap:7}}><Shield size={15} color="#34d399"/> Trusted outlet network</span>
                <span style={{color:'#9fb6c8',fontSize:13,display:'inline-flex',alignItems:'center',gap:7}}><Clock size={15} color="#34d399"/> Convenient delivery</span>
              </div>
              <div className="ag-hero-stats" style={{display:'flex',alignItems:'center',gap:30,marginTop:42,flexWrap:'wrap'}}>
                {[
                  // Only real numbers: hidden until outlets have loaded
                  ...(vendors.length > 0 ? [{num:`${vendors.length}+`,label:'Active outlets'}] : []),
                ].map(item=><div key={item.label} style={{textAlign:'left'}}><p style={{fontFamily:'var(--font-display)',fontSize:25,fontWeight:700,color:'#f0f6ff',margin:0,lineHeight:1}}>{item.num}</p><p style={{fontSize:11,color:'#7896aa',margin:'6px 0 0',textTransform:'uppercase',letterSpacing:'.08em'}}>{item.label}</p></div>)}
              </div>
            </div>
            <div className="ag-hero-art" aria-label="Real AquaGas cylinder and burner product photography" style={{position:'relative',minHeight:440,display:'flex',alignItems:'center',justifyContent:'center'}}>
              <div className="ag-art-glow"/>
              <div className="ag-delivery-card ag-photo-card">
                <div className="ag-card-top"><span className="ag-live-dot"/> AQUAGAS HOME ESSENTIALS <span className="ag-card-menu">•••</span></div>
                <div className="ag-photo-stage">
                  <img src="/aquagas-gas-showcase.webp" alt="Real LPG gas cylinders and heavy-duty gas burner" className="ag-gas-photo"/>
                  <div className="ag-photo-shade"/>
                  <div className="ag-floating-check"><Shield size={17}/> Trusted gas essentials</div>
                  <div className="ag-floating-time"><Clock size={16}/> Convenient delivery</div>
                </div>
                <div className="ag-card-bottom"><div><strong>Gas, burners & accessories</strong><span>Quality essentials for your home</span></div><span className="ag-card-arrow"><ArrowRight size={18}/></span></div>
              </div>
              <div className="ag-orbit ag-orbit-one"/><div className="ag-orbit ag-orbit-two"/>
            </div>      </div>

          <div style={{ position: 'absolute', bottom: 32, left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Scroll</span>
            <ChevronDown size={18} color="var(--text-muted)" style={{ animation: 'scroll-bounce 1.6s ease-in-out infinite' }} />
          </div>
        </section>

        {/* ═══════════════════════════════════════════════
            STAT BANNER
        ═══════════════════════════════════════════════ */}
        <section className="ag-home-statband" style={{ background: 'var(--ink-2)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '48px 24px' }}>
          <div style={{ maxWidth: 1280, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
            <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.08), rgba(16,185,129,0.02))', border: '1px solid rgba(16,185,129,0.18)', borderRadius: 20, padding: '28px 28px', display: 'flex', alignItems: 'center', gap: 20 }}>
              <div style={{ width: 56, height: 56, background: 'rgba(16,185,129,0.15)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <ShoppingBag size={26} color="#10b981" />
              </div>
              <div>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, color: '#f0f6ff', margin: 0, lineHeight: 1 }}>{vendors.length > 0 ? `${vendors.length}+` : '—'}</p>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '5px 0 0', fontWeight: 500 }}>Active Outlets</p>
              </div>
            </div>
            <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.08), rgba(59,130,246,0.02))', border: '1px solid rgba(59,130,246,0.18)', borderRadius: 20, padding: '28px 28px', display: 'flex', alignItems: 'center', gap: 20 }}>
              <div style={{ width: 56, height: 56, background: 'rgba(59,130,246,0.15)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Zap size={26} color="#3b82f6" />
              </div>
              <div>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, color: '#f0f6ff', margin: 0, lineHeight: 1 }}>Fast</p>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '5px 0 0', fontWeight: 500 }}>Doorstep Delivery</p>
              </div>
            </div>
            <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.08), rgba(16,185,129,0.02))', border: '1px solid rgba(16,185,129,0.18)', borderRadius: 20, padding: '28px 28px', display: 'flex', alignItems: 'center', gap: 20 }}>
              <div style={{ width: 56, height: 56, background: 'rgba(16,185,129,0.15)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Shield size={26} color="#10b981" />
              </div>
              <div>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, color: '#f0f6ff', margin: 0, lineHeight: 1 }}>Verified</p>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '5px 0 0', fontWeight: 500 }}>Trusted Outlets</p>
              </div>
            </div>
            <div className="stat-card" style={{ background: 'linear-gradient(135deg, rgba(59,130,246,0.08), rgba(59,130,246,0.02))', border: '1px solid rgba(59,130,246,0.18)', borderRadius: 20, padding: '28px 28px', display: 'flex', alignItems: 'center', gap: 20 }}>
              <div style={{ width: 56, height: 56, background: 'rgba(59,130,246,0.15)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Clock size={26} color="#3b82f6" />
              </div>
              <div>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, color: '#f0f6ff', margin: 0, lineHeight: 1 }}>24/7</p>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '5px 0 0', fontWeight: 500 }}>Customer Support</p>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════
            MAIN CONTENT
        ═══════════════════════════════════════════════ */}
        <div className="ag-home-content" style={{ maxWidth: 1280, margin: '0 auto', padding: '72px 24px' }}>

          {/* Error */}
          {error && (
            <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 16, padding: '20px 24px', marginBottom: 40, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <p style={{ color: '#fca5a5', fontWeight: 600, margin: 0, fontSize: 15 }}>Unable to load data</p>
                <p style={{ color: '#f87171', fontSize: 13, margin: '4px 0 0' }}>{error}</p>
              </div>
              <button onClick={fetchData} style={{ background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', borderRadius: 10, padding: '8px 20px', fontWeight: 600, fontSize: 14, cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
                Retry
              </button>
            </div>
          )}

          {/* ─────────────────────────────────────── */}
          {/* FEATURED PRODUCTS                        */}
          {/* ─────────────────────────────────────── */}
          {(loading || featuredProducts.length > 0) && (
            <section style={{ marginBottom: 88 }}>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 40, flexWrap: 'wrap', gap: 16 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <div style={{ width: 28, height: 2, background: 'linear-gradient(90deg,#10b981,#3b82f6)', borderRadius: 2 }} />
                    <span style={{ fontSize: 11, fontWeight: 600, color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Handpicked for you</span>
                  </div>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 700, color: '#f0f6ff', margin: 0, letterSpacing: '-0.025em', lineHeight: 1.1 }}>Featured Products</h2>
                  <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: 15, fontWeight: 400 }}>Popular cylinders & accessories</p>
                </div>
                <Link href="/shop" className="btn-glow-green" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#fff', padding: '13px 28px', borderRadius: 12, fontWeight: 600, fontSize: 15, textDecoration: 'none' }}>
                  View All <ArrowRight size={16} />
                </Link>
              </div>
              {loading ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 24 }}>
                  {[...Array(4)].map((_, i) => (
                    <div key={i} style={{ borderRadius: 20, overflow: 'hidden', border: '1px solid var(--border)' }}>
                      <div className="skeleton" style={{ height: 200 }} />
                      <div style={{ padding: 20 }}>
                        <div className="skeleton" style={{ height: 14, marginBottom: 10 }} />
                        <div className="skeleton" style={{ height: 14, width: '60%' }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 24 }}>
                  {featuredProducts.map((product) => {
                    const outlet = getOutletForProduct(product);
                    return outlet ? (
                      <div className="product-card-wrap" key={product.id || (product as any).product_id}>
                        <ProductCard product={product} outlet={outlet} compact />
                      </div>
                    ) : null;
                  })}
                </div>
              )}
            </section>
          )}

          {/* Category tiles */}
          <section style={{ marginBottom: 56 }} aria-label="Shop by category">
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, color: '#0f2a22', margin: '0 0 20px' }}>Shop by category</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 14 }}>
              {[
                { label: 'Refill', sub: 'Swap your empty cylinder', icon: <Flame size={26} />, c: '#0b6b46', bg: '#e3f5ea' },
                { label: 'New Cylinder', sub: 'Buy a full cylinder', icon: <Package size={26} />, c: '#c2410c', bg: '#ffedd5' },
                { label: 'Accessories', sub: 'Regulators, hoses, burners', icon: <Wrench size={26} />, c: '#0369a1', bg: '#e0f2fe' },
                { label: 'Kitchen & Home', sub: 'Everyday essentials', icon: <UtensilsCrossed size={26} />, c: '#7c3aed', bg: '#ede9fe' },
              ].map((t) => (
                <Link key={t.label} href={`/shop?category=${encodeURIComponent(t.label)}`} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 18, borderRadius: 18, background: '#fff', border: '1px solid #dbe5dc', textDecoration: 'none', boxShadow: '0 4px 14px rgba(16,42,34,.05)' }}>
                  <span style={{ width: 52, height: 52, borderRadius: 14, background: t.bg, color: t.c, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{t.icon}</span>
                  <span>
                    <span style={{ display: 'block', fontWeight: 700, fontSize: 16, color: '#0f2a22' }}>{t.label}</span>
                    <span style={{ display: 'block', fontSize: 13, color: '#4d6358', marginTop: 2 }}>{t.sub}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* ─────────────────────────────────────────────────────
              OUTLETS & VENDORS — Tabbed section
          ──────────────────────────────────────────────────────── */}
          <section style={{ marginBottom: 88 }}>

            {/* Section header */}
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <div style={{ width: 28, height: 2, background: 'linear-gradient(90deg,#3b82f6,#10b981)', borderRadius: 2 }} />
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#3b82f6', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                    {userLocation ? 'Based on your GPS' : 'Available now'}
                  </span>
                </div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 700, color: '#f0f6ff', margin: 0, letterSpacing: '-0.025em', lineHeight: 1.1 }}>
                  Outlets Near You
                </h2>
                <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: 15, fontWeight: 400 }}>Verified vendors ready to deliver</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                aria-expanded={showAll}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#3b82f6', background: 'none', border: 'none', borderBottom: '1px solid rgba(59,130,246,0.3)', padding: '0 0 2px', cursor: 'pointer', fontWeight: 600, fontSize: 15, fontFamily: 'var(--font-body)' }}
              >
                {showAll ? 'Show less' : 'View All'} <ArrowRight size={15} />
              </button>
            </div>

            {/* Tabs */}
            <div className="ag-home-tabs" style={{ display: 'flex', gap: 0, borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: 32 }}>
              {[
                { id: 'outlets', label: 'Shop by Outlet', icon: <Store size={15} /> },
                { id: 'vendors', label: 'All Vendors', icon: <Package size={15} /> },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as 'outlets' | 'vendors')}
                  className={activeTab === tab.id ? 'tab-active' : 'tab-inactive'}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '10px 20px', fontSize: 14, fontWeight: 600,
                    background: 'none', border: 'none', cursor: 'pointer',
                    fontFamily: 'var(--font-body)', transition: 'all .2s ease',
                    marginBottom: -1,
                  }}
                >
                  {tab.icon} {tab.label}
                </button>
              ))}
            </div>

            {/* ── Tab: Shop by Outlet ──────────────────────── */}
            {activeTab === 'outlets' && (
              <div>
                {/* Loading state */}
                {outletsLoading && outlets.length === 0 && (
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '64px 0' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 48, height: 48, border: '3px solid rgba(16,185,129,0.15)', borderTop: '3px solid #10b981', borderRadius: '50%', animation: 'spin 0.9s linear infinite' }} />
                      <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>Loading outlets…</span>
                    </div>
                  </div>
                )}

                {/* All outlets: one horizontal row, or a full grid after View All */}
                {outlets.length > 0 && (
                  <div
                    className={
                      showAll
                        ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4'
                        : 'flex gap-4 overflow-x-auto snap-x pb-3'
                    }
                  >
                    {outlets.map((outlet) => (
                      <div key={outlet.id} className={showAll ? 'flex' : 'flex w-[260px] flex-shrink-0 snap-start'}>
                        <OutletTile outlet={outlet} />
                      </div>
                    ))}
                  </div>
                )}

                {/* Empty state */}
                {!outletsLoading && outlets.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '72px 24px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 24 }}>
                    <div className="float-icon" style={{ width: 72, height: 72, background: 'rgba(16,185,129,0.1)', borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                      <Store size={32} color="#10b981" />
                    </div>
                    <p style={{ color: '#f0f6ff', fontSize: 18, fontWeight: 600, margin: '0 0 8px', fontFamily: 'var(--font-display)' }}>No outlet products found</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: '0 0 24px' }}>Products may still be loading or unavailable in your area</p>
                    <button
                      onClick={fetchOutlets}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)', color: '#10b981', borderRadius: 10, padding: '10px 22px', fontWeight: 600, fontSize: 14, cursor: 'pointer', fontFamily: 'var(--font-body)' }}
                    >
                      <RefreshCw size={15} /> Retry
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ── Tab: All Vendors grid ─────────────────────── */}
            {activeTab === 'vendors' && (
              <>
                {loading && (
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '64px 0' }}>
                    <div style={{ width: 48, height: 48, border: '3px solid rgba(16,185,129,0.15)', borderTop: '3px solid #10b981', borderRadius: '50%', animation: 'spin 0.9s linear infinite' }} />
                  </div>
                )}
                {!loading && vendors.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 24 }}>
                    {(showAll ? vendors : vendors.slice(0, 6)).map((vendor) => (
                      <div className="vendor-card-wrap" key={vendor.id}>
                        <VendorCard outlet={vendor} />
                      </div>
                    ))}
                  </div>
                )}
                {!loading && !error && vendors.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '72px 24px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 24 }}>
                    <div className="float-icon" style={{ width: 72, height: 72, background: 'rgba(59,130,246,0.1)', borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                      <MapPin size={32} color="#3b82f6" />
                    </div>
                    <p style={{ color: '#f0f6ff', fontSize: 18, fontWeight: 600, margin: '0 0 8px', fontFamily: 'var(--font-display)' }}>No outlets found</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: 0 }}>Please check back shortly</p>
                  </div>
                )}
              </>
            )}
          </section>

          {/* ─────────────────────────────────────── */}
          {/* WHY AQUAGAS                              */}
          {/* ─────────────────────────────────────── */}
          <section style={{ marginBottom: 88 }}>
            <div style={{ textAlign: 'center', marginBottom: 48 }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <div style={{ width: 28, height: 2, background: 'linear-gradient(90deg,#10b981,transparent)', borderRadius: 2 }} />
                <span style={{ fontSize: 11, fontWeight: 600, color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Why choose us</span>
                <div style={{ width: 28, height: 2, background: 'linear-gradient(270deg,#3b82f6,transparent)', borderRadius: 2 }} />
              </div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(26px, 3.5vw, 38px)', fontWeight: 700, color: '#f0f6ff', margin: 0, letterSpacing: '-0.025em' }}>
                Built for Kenya
              </h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 20 }}>
              {[
                { icon: <Zap size={28} color="#10b981" />, color: '#10b981', title: 'Same-Day Delivery', desc: 'Order before 4 PM and get your gas delivered the same day across Nairobi, Kiambu, Machakos, and more.' },
                { icon: <Shield size={28} color="#3b82f6" />, color: '#3b82f6', title: 'Safety First', desc: "All our partner outlets are Kenya Energy Regulation Board certified. Your family's safety is non-negotiable." },
                { icon: <Star size={28} color="#10b981" />, color: '#10b981', title: 'Trusted Vendors', desc: 'Every vendor is vetted, rated by real customers, and monitored for quality and reliability.' },
              ].map((feat) => (
                <div key={feat.title} className="stat-card" style={{ background: `linear-gradient(145deg, ${feat.color}08, ${feat.color}02)`, border: `1px solid ${feat.color}20`, borderRadius: 22, padding: '36px 32px' }}>
                  <div style={{ width: 60, height: 60, background: `${feat.color}14`, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 22 }}>
                    {feat.icon}
                  </div>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: '#f0f6ff', margin: '0 0 12px', letterSpacing: '-0.02em' }}>{feat.title}</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: 15, lineHeight: 1.65, margin: 0 }}>{feat.desc}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* ═══════════════════════════════════════════════
            CTA BANNER
        ═══════════════════════════════════════════════ */}
        <section style={{ position: 'relative', overflow: 'hidden', background: 'linear-gradient(135deg, #031a0e 0%, #041a2e 50%, #020d18 100%)', borderTop: '1px solid var(--border)', padding: '80px 24px' }}>
          <div style={{ position: 'absolute', top: -80, right: '20%', width: 300, height: 300, background: 'radial-gradient(circle, rgba(16,185,129,0.14) 0%, transparent 70%)', borderRadius: '50%', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', bottom: -60, left: '10%', width: 250, height: 250, background: 'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)', borderRadius: '50%', pointerEvents: 'none' }} />
          <div style={{ position: 'relative', maxWidth: 720, margin: '0 auto', textAlign: 'center' }}>
            <div style={{ display: 'inline-block', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 100, padding: '5px 18px', marginBottom: 24 }}>
              <span style={{ fontSize: 12, color: '#10b981', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Limited time — free delivery on first order</span>
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(32px, 5vw, 56px)', fontWeight: 900, color: '#f0f6ff', margin: '0 0 18px', letterSpacing: '-0.03em', lineHeight: 1.1 }}>
              Ready to Order?
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 18, lineHeight: 1.65, margin: '0 0 44px', fontWeight: 400 }}>
              Get cooking gas delivered safely and swiftly right to your doorstep — wherever you are in Nairobi.
            </p>
            <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/shop" className="btn-glow-green" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, color: '#fff', padding: '18px 40px', borderRadius: 14, fontWeight: 700, fontSize: 17, textDecoration: 'none', letterSpacing: '-0.01em' }}>
                <Flame size={20} /> Shop Now
              </Link>
              <Link href="/about" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, color: '#94a3b8', padding: '18px 40px', borderRadius: 14, fontWeight: 600, fontSize: 17, textDecoration: 'none', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)' }}>
                Learn More
              </Link>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════
            FOOTER BAR
        ═══════════════════════════════════════════════ */}
        <div style={{ background: '#020a14', borderTop: '1px solid var(--border)', padding: '20px 24px' }}>
          <div style={{ maxWidth: 1280, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <span style={{ fontFamily: 'var(--font-display)', color: '#10b981', fontWeight: 700, fontSize: 18, letterSpacing: '-0.02em' }}>AquaGas</span>
            <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>© {new Date().getFullYear()} AquaGas Kenya. All rights reserved.</span>
            <div style={{ display: 'flex', gap: 24 }}>
              {['Privacy', 'Terms', 'Contact'].map((link) => (
                <a key={link} href="#" style={{ color: 'var(--text-muted)', fontSize: 13, textDecoration: 'none', fontWeight: 500 }}>{link}</a>
              ))}
            </div>
          </div>
        </div>

      </div>
    </>
  );
}