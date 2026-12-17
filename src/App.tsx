/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { PlanId, ProfileKey, WristbandColor } from './data/helpMeNowData';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import {
  AnchorProjection,
  PersistentWristband3D,
} from './components/PersistentWristband3D';
import { WristbandScrollySection } from './components/WristbandScrollySection';
import { RescueSimulatorSection } from './components/RescueSimulatorSection';
import { ProfilesSection } from './components/ProfilesSection';
import { SecuritySection } from './components/SecuritySection';
import { ActivationStepsSection } from './components/ActivationStepsSection';
import { PricingSection } from './components/PricingSection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { LoginModal, OrderModal } from './components/Modals';
import { CustomerDashboardPage } from './components/CustomerDashboardPage';
import { AdminPortalPage } from './components/AdminPortalPage';
import { QrScanModal } from './components/QrScanModal';
import { apiRequest, type AuthUser } from './utils/api';

type AppRoute = 'home' | 'dashboard' | 'admin';

function getAppRoute(): AppRoute {
  const p = window.location.pathname.replace(/\/+$/, '') || '/';
  if (p === '/admin') return 'admin';
  if (p === '/dashboard') return 'dashboard';
  return 'home';
}

export default function App() {
  const [appRoute, setAppRoute] = useState<AppRoute>(getAppRoute);
  const [selectedColor, setSelectedColor] = useState<WristbandColor>('black');
  const [activeProfile, setActiveProfile] = useState<ProfileKey>('senior');
  const [selectedPlan, setSelectedPlan] = useState<PlanId>('semiannual');
  const [orderProfile, setOrderProfile] = useState<ProfileKey>('senior');

  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginModalTab, setLoginModalTab] = useState<'login' | 'register'>('login');
  const [pendingOrderAfterAuth, setPendingOrderAfterAuth] = useState<{
    profile: ProfileKey;
    plan: PlanId;
  } | null>(null);
  const [accountRefreshTrigger, setAccountRefreshTrigger] = useState(0);

  // Auth session stored strictly in React memory (no localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);

  // QR scan route support (/?qr=HMN-XXXXXX)
  const [activeQrCode, setActiveQrCode] = useState<string | null>(null);
  const [pendingQrCode, setPendingQrCode] = useState<string | null>(null);

  const [scrollyStage, setScrollyStage] = useState(0);
  const [inScrollyZone, setInScrollyZone] = useState(false);
  const [anchor, setAnchor] = useState<AnchorProjection>({
    x: 0,
    y: 0,
    visible: false,
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qrParam = params.get('qr');
    if (qrParam && qrParam.trim()) {
      setActiveQrCode(qrParam.trim().toUpperCase());
    }

    const handlePopState = () => {
      setAppRoute(getAppRoute());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = useCallback((path: '/' | '/dashboard' | '/admin') => {
    window.history.pushState({}, '', path);
    setAppRoute(path === '/admin' ? 'admin' : path === '/dashboard' ? 'dashboard' : 'home');
    window.scrollTo({ top: 0 });
  }, []);

  const handleScrollStateChange = useCallback(
    (state: {
      globalProgress: number;
      scrollyStage: number;
      inScrollyZone: boolean;
      anchor: AnchorProjection;
    }) => {
      setScrollyStage((prev) => (prev !== state.scrollyStage ? state.scrollyStage : prev));
      setInScrollyZone((prev) => (prev !== state.inScrollyZone ? state.inScrollyZone : prev));
      setAnchor(state.anchor);
    },
    []
  );

  const openLoginModal = (tab: 'login' | 'register' = 'login') => {
    setLoginModalTab(tab);
    setLoginModalOpen(true);
  };

  const openOrderModal = (
    profile: ProfileKey = activeProfile,
    plan: PlanId = selectedPlan
  ) => {
    setOrderProfile(profile);
    setSelectedPlan(plan);
    if (!authToken || !authUser) {
      setPendingOrderAfterAuth({ profile, plan });
      setLoginModalTab('login');
      setLoginModalOpen(true);
      return;
    }
    setOrderModalOpen(true);
  };

  const scrollToSimulator = (profile?: ProfileKey) => {
    if (profile) {
      setActiveProfile(profile);
    }
    const target = document.getElementById('ficha-rescate');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const openQrPreview = (code: string) => {
    const normalized = code.trim().toUpperCase();
    setActiveQrCode(normalized);
    const url = new URL(window.location.href);
    url.searchParams.set('qr', normalized);
    window.history.replaceState({}, '', url.toString());
  };

  const closeQrPreview = () => {
    setActiveQrCode(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('qr');
    window.history.replaceState({}, '', url.toString());
  };

  const handleAuthSuccess = async (token: string, user: AuthUser) => {
    setAuthToken(token);
    setAuthUser(user);

    if (pendingQrCode) {
      const codeToClaim = pendingQrCode;
      setPendingQrCode(null);
      setPendingOrderAfterAuth(null);
      try {
        await apiRequest('/api/account/claim-wristband', {
          method: 'POST',
          token,
          body: { code: codeToClaim },
        });
      } catch {
        // User can retry claiming inside /dashboard if already claimed
      }
      setAccountRefreshTrigger((n) => n + 1);
      navigateTo('/dashboard');
      return;
    }

    if (pendingOrderAfterAuth && appRoute !== 'admin') {
      const nextOrder = pendingOrderAfterAuth;
      setPendingOrderAfterAuth(null);
      setOrderProfile(nextOrder.profile);
      setSelectedPlan(nextOrder.plan);
      setAccountRefreshTrigger((n) => n + 1);
      setOrderModalOpen(true);
      return;
    }

    if (appRoute !== 'admin') {
      setAccountRefreshTrigger((n) => n + 1);
      navigateTo('/dashboard');
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setAuthUser(null);
    if (appRoute === 'dashboard') {
      navigateTo('/');
    }
  };

  if (appRoute === 'admin') {
    return (
      <MotionConfig reducedMotion="user">
        <AdminPortalPage
          authToken={authToken}
          authUser={authUser}
          onAuthSuccess={handleAuthSuccess}
          onLogout={handleLogout}
          onNavigateHome={() => navigateTo('/')}
          onTestQr={openQrPreview}
        />
        <div className="print:hidden">
          <QrScanModal
            qrCode={activeQrCode}
            onClose={closeQrPreview}
            authToken={authToken}
            authUser={authUser}
            onRequestClaimWithLogin={() => {}}
            onClaimedSuccess={() => {}}
          />
        </div>
      </MotionConfig>
    );
  }

  if (appRoute === 'dashboard') {
    return (
      <MotionConfig reducedMotion="user">
        <CustomerDashboardPage
          authToken={authToken}
          authUser={authUser}
          onAuthSuccess={handleAuthSuccess}
          onLogout={handleLogout}
          onNavigateHome={() => navigateTo('/')}
          onTestQr={openQrPreview}
          onOpenOrder={() => openOrderModal()}
          refreshTrigger={accountRefreshTrigger}
        />
        <div className="print:hidden">
          <OrderModal
            isOpen={orderModalOpen}
            onClose={() => setOrderModalOpen(false)}
            initialProfile={orderProfile}
            initialColor={selectedColor}
            initialPlan={selectedPlan}
            onColorChange={setSelectedColor}
            authToken={authToken}
            authUser={authUser}
            onOrderCreated={() => setAccountRefreshTrigger((n) => n + 1)}
          />
          <QrScanModal
            qrCode={activeQrCode}
            onClose={closeQrPreview}
            authToken={authToken}
            authUser={authUser}
            onRequestClaimWithLogin={(code) => {
              closeQrPreview();
              setPendingQrCode(code);
              openLoginModal('login');
            }}
            onClaimedSuccess={() => {
              setAccountRefreshTrigger((n) => n + 1);
            }}
          />
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-gradient-to-b from-white via-[#F4F8FF] to-[#EBF3FF] text-[#0A2540]">
        {/* Compact, Scattered Asymmetric Purple + Light-Blue Gradients (starts at y=0 under Navbar) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[470px] sm:h-[520px] z-0 overflow-hidden print:hidden"
          style={{
            maskImage: 'linear-gradient(to bottom, black 45%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, black 45%, transparent 100%)',
          }}
        >
          {/* Off-center upper-left purple blob */}
          <div
            className="absolute -top-20 left-[14%] w-[320px] sm:w-[390px] h-[240px] rounded-[46%_54%_62%_38%/48%_42%_58%_52%] -rotate-12 blur-3xl"
            style={{
              background:
                'radial-gradient(circle at 35% 40%, rgba(168, 85, 247, 0.34), rgba(139, 92, 246, 0.14) 65%, transparent 100%)',
            }}
          />
          {/* Asymmetric upper-right light-blue scatter */}
          <div
            className="absolute -top-12 right-[12%] w-[340px] sm:w-[410px] h-[230px] rounded-[60%_40%_35%_65%/50%_60%_40%_50%] rotate-15 blur-3xl"
            style={{
              background:
                'radial-gradient(circle at 60% 45%, rgba(125, 211, 252, 0.42), rgba(147, 197, 253, 0.16) 68%, transparent 100%)',
            }}
          />
          {/* Central-right violet accent pocket */}
          <div
            className="absolute top-16 left-[48%] w-[260px] sm:w-[310px] h-[190px] rounded-full rotate-6 blur-2xl"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(192, 132, 252, 0.28), rgba(167, 139, 250, 0.12) 65%, transparent 100%)',
            }}
          />
          {/* Lower-left sky-blue offset wisp */}
          <div
            className="absolute top-28 left-[24%] w-[250px] sm:w-[300px] h-[170px] rounded-full -rotate-18 blur-2xl"
            style={{
              background:
                'radial-gradient(circle at 45% 55%, rgba(103, 232, 249, 0.28), rgba(186, 230, 253, 0.16) 65%, transparent 100%)',
            }}
          />
          {/* Small top-edge purple-ice highlight */}
          <div
            className="absolute -top-16 left-[34%] w-[220px] h-[150px] rounded-full rotate-24 blur-2xl"
            style={{
              background:
                'radial-gradient(circle, rgba(147, 51, 234, 0.2), transparent 72%)',
            }}
          />
        </div>

        {/* Persistent Full-Page 3D Wristband Stage */}
        <div className="print:hidden">
          <PersistentWristband3D
            selectedColor={selectedColor}
            activeStageIndex={scrollyStage}
            inScrollyZone={inScrollyZone}
            onScrollStateChange={handleScrollStateChange}
          />
        </div>

        <Navbar
          authUser={authUser}
          onOpenLogin={(tab = 'login') => openLoginModal(tab)}
          onOpenAccount={() => {
            setAccountRefreshTrigger((n) => n + 1);
            navigateTo('/dashboard');
          }}
          onLogout={handleLogout}
          onOpenOrder={() => openOrderModal()}
        />

        <main className="print:hidden">
          <HeroSection
            onOpenOrder={() => openOrderModal()}
            onJumpToSimulator={() => scrollToSimulator()}
          />

          <WristbandScrollySection
            activeStageIndex={scrollyStage}
            inScrollyZone={inScrollyZone}
            anchor={anchor}
            selectedColor={selectedColor}
            onSelectColor={setSelectedColor}
            onOpenOrder={() => openOrderModal()}
          />

          <RescueSimulatorSection
            activeProfile={activeProfile}
            onSelectProfile={setActiveProfile}
            onOpenOrder={(profile) => openOrderModal(profile)}
          />

          <ProfilesSection
            onPreviewProfile={(profile) => scrollToSimulator(profile)}
          />

          <SecuritySection />

          <ActivationStepsSection />

          <PricingSection
            selectedColor={selectedColor}
            onSelectColor={setSelectedColor}
            selectedPlan={selectedPlan}
            onSelectPlan={setSelectedPlan}
            onOrderWithSelection={(planId) => openOrderModal(activeProfile, planId)}
          />

          <FaqSection />
        </main>

        <div className="print:hidden">
          <Footer
            onOpenOrder={() => openOrderModal()}
            onOpenLogin={() =>
              authUser ? navigateTo('/dashboard') : openLoginModal('login')
            }
          />
        </div>

        <div className="print:hidden">
          <OrderModal
            isOpen={orderModalOpen}
            onClose={() => setOrderModalOpen(false)}
            initialProfile={orderProfile}
            initialColor={selectedColor}
            initialPlan={selectedPlan}
            onColorChange={setSelectedColor}
            authToken={authToken}
            authUser={authUser}
            onOrderCreated={() => setAccountRefreshTrigger((n) => n + 1)}
            onGoToDashboard={() => {
              setOrderModalOpen(false);
              navigateTo('/dashboard');
            }}
          />

          <LoginModal
            isOpen={loginModalOpen}
            onClose={() => {
              setLoginModalOpen(false);
              setPendingQrCode(null);
              setPendingOrderAfterAuth(null);
            }}
            onAuthSuccess={handleAuthSuccess}
            initialTab={loginModalTab}
            pendingQrCode={pendingQrCode}
            pendingOrder={Boolean(pendingOrderAfterAuth)}
          />

          <QrScanModal
            qrCode={activeQrCode}
            onClose={closeQrPreview}
            authToken={authToken}
            authUser={authUser}
            onRequestClaimWithLogin={(code) => {
              closeQrPreview();
              setPendingQrCode(code);
              openLoginModal('login');
            }}
            onClaimedSuccess={() => {
              setAccountRefreshTrigger((n) => n + 1);
            }}
          />
        </div>
      </div>
    </MotionConfig>
  );
}
