/**
 * Root Application Shell (`App.tsx`)
 *
 * Coordinates top-level navigation tabs, status/onboarding banners,
 * and modals while delegating all domain logic to `useTronspotStore`
 * and focused feature components.
 */
import { useMemo, useState } from 'react';
import { AlertTriangle, MapPin, ShieldCheck } from 'lucide-react';
import { formatWilayaLabel } from './data/wilayas';
import { useTronspotStore } from './hooks/useTronspotStore';
import { Conversation, Listing, ListingKind, TruckType, WorkspaceViewMode } from './types/marketplace';
import {
  canUserPostEmptyReturn,
  filterAndSortListings,
  getPendingMandatoryRatings,
  ListingWithDistance,
} from './utils/logistics';
import { formatArabicCount } from './utils/arabicGrammar';
import { mergeSiteContent } from './utils/siteContent';
import { resolveDefaultWorkspaceMode, WORKSPACE_THEMES } from './utils/workspaceTheme';
import { ActiveTab, Header } from './components/Header';
import { ListingCard } from './components/ListingCard';
import { MarketplaceHero } from './components/feed/MarketplaceHero';
import { RoleWorkspaceBar } from './components/feed/RoleWorkspaceBar';
import { DriverReturnModePanel } from './components/feed/DriverReturnModePanel';
import { ProximityFilterBar } from './components/feed/ProximityFilterBar';
import { Footer } from './components/layout/Footer';
import { PostListingModal } from './components/PostListingModal';
import { ListingDetailModal } from './components/ListingDetailModal';
import { ChatWorkspace } from './components/ChatWorkspace';
import { MandatoryRatingModal } from './components/MandatoryRatingModal';
import { ProfileView } from './components/ProfileView';
import { AuthDisclaimerModal } from './components/AuthDisclaimerModal';
import { ReportModal } from './components/ReportModal';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { KycVerificationModal } from './components/KycVerificationModal';
import { LegalComplianceModal, LegalModalTab } from './components/legal/LegalComplianceModal';
import { VipBetaModal } from './components/VipBetaModal';

export default function App() {
  const store = useTronspotStore();

  // ---- Navigation & Feed Filter State ----
  const [activeTab, setActiveTab] = useState<ActiveTab>('freight');
  const [proximityRadiusKm, setProximityRadiusKm] = useState<number | null>(null);
  const [originFilter, setOriginFilter] = useState('');
  const [destinationFilter, setDestinationFilter] = useState('');
  const [truckFilter, setTruckFilter] = useState<TruckType | 'all'>('all');
  const [needsLoadersOnly, setNeedsLoadersOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // ---- Role-Adaptive Uniform & Modal State ----
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceViewMode>(() =>
    resolveDefaultWorkspaceMode(store.profile.role)
  );
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [postModalDefaultKind, setPostModalDefaultKind] = useState<ListingKind | null>(null);
  const [selectedListing, setSelectedListing] = useState<ListingWithDistance | null>(null);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [ratingTargetConv, setRatingTargetConv] = useState<Conversation | null>(null);
  const [reportTargetListing, setReportTargetListing] = useState<Listing | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [kycModalOpen, setKycModalOpen] = useState(false);
  const [vipModalOpen, setVipModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalModalTab | null>(null);

  const workspaceTheme = WORKSPACE_THEMES[workspaceMode];

  const pendingRatings = useMemo(
    () =>
      store.platformSettings.mandatoryRatingEnabled
        ? getPendingMandatoryRatings(store.conversations, store.currentUserId)
        : [],
    [store.platformSettings.mandatoryRatingEnabled, store.conversations, store.currentUserId]
  );

  const canAccessAdmin = Boolean(
    store.currentAdminMember && store.currentAdminMember.status === 'active'
  );

  const siteContent = useMemo(
    () => mergeSiteContent(store.platformSettings.siteContent),
    [store.platformSettings.siteContent]
  );

  const activeKind = activeTab === 'empty_return' ? 'empty_return' : 'freight';

  const visibleListings = useMemo(
    () =>
      filterAndSortListings(store.listings, {
        kind: activeKind,
        userWilayaCode: store.profile.currentWilayaCode,
        proximityRadiusKm,
        originWilayaCode: originFilter,
        destinationWilayaCode: destinationFilter,
        truckType: truckFilter,
        needsLoadersOnly,
        searchQuery,
      }),
    [
      store.listings,
      activeKind,
      store.profile.currentWilayaCode,
      proximityRadiusKm,
      originFilter,
      destinationFilter,
      truckFilter,
      needsLoadersOnly,
      searchQuery,
    ]
  );

  const nearbyCount = useMemo(
    () =>
      filterAndSortListings(store.listings, {
        kind: activeKind,
        userWilayaCode: store.profile.currentWilayaCode,
        proximityRadiusKm: 100,
        originWilayaCode: '',
        destinationWilayaCode: '',
        truckType: 'all',
        needsLoadersOnly: false,
        searchQuery: '',
      }).length,
    [store.listings, activeKind, store.profile.currentWilayaCode]
  );

  const nearbyAlerts = useMemo(() => {
    const freightNearby = filterAndSortListings(store.listings, {
      kind: 'freight',
      userWilayaCode: store.profile.currentWilayaCode,
      proximityRadiusKm: 100,
      originWilayaCode: '',
      destinationWilayaCode: '',
      truckType: 'all',
      needsLoadersOnly: false,
      searchQuery: '',
    });
    const returnNearby = filterAndSortListings(store.listings, {
      kind: 'empty_return',
      userWilayaCode: store.profile.currentWilayaCode,
      proximityRadiusKm: 100,
      originWilayaCode: '',
      destinationWilayaCode: '',
      truckType: 'all',
      needsLoadersOnly: false,
      searchQuery: '',
    });
    return [...freightNearby, ...returnNearby].sort(
      (a, b) => (a.distanceFromUserKm ?? 9999) - (b.distanceFromUserKm ?? 9999)
    );
  }, [store.listings, store.profile.currentWilayaCode]);

  const hasActiveFilters =
    proximityRadiusKm !== null ||
    originFilter !== '' ||
    destinationFilter !== '' ||
    truckFilter !== 'all' ||
    needsLoadersOnly ||
    searchQuery.trim() !== '';

  function resetFilters() {
    setProximityRadiusKm(null);
    setOriginFilter('');
    setDestinationFilter('');
    setTruckFilter('all');
    setNeedsLoadersOnly(false);
    setSearchQuery('');
  }

  function openPostModalWithKind(kind?: ListingKind) {
    setPostModalDefaultKind(kind ?? null);
    setPostModalOpen(true);
  }

  return (
    <div
      className={`min-h-screen flex flex-col ${workspaceTheme.pageBgClass} text-slate-900 pb-16 md:pb-0 transition-colors`}
    >
      <Header
        activeTab={activeTab}
        workspaceMode={workspaceMode}
        onSelectTab={setActiveTab}
        onOpenPostModal={() => openPostModalWithKind()}
        pendingRatingsCount={pendingRatings.length}
        conversationsCount={store.conversations.length}
        currentWilayaCode={store.profile.currentWilayaCode}
        nearbyAlerts={nearbyAlerts}
        onSelectAlertListing={(listing) => setSelectedListing(listing)}
        showAdminTab={canAccessAdmin || !store.isCloudMode}
      />

      {/* Director Global Announcement Banner */}
      {store.platformSettings.announcementBanner.trim().length > 0 && (
        <div
          data-testid="director-announcement-banner"
          className="bg-[#0B6E4F] text-white text-xs font-medium py-2 px-4 text-center"
        >
          <div className="max-w-7xl mx-auto truncate">
            {store.platformSettings.announcementBanner}
          </div>
        </div>
      )}

      {/* Non-blocking Toast Banner */}
      {store.toast && (
        <div role="status" className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-3">
          <div
            className={`px-4 py-3 rounded-lg border text-sm font-medium flex items-center justify-between gap-3 ${
              store.toast.tone === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : store.toast.tone === 'info'
                ? 'bg-slate-900 border-slate-800 text-white'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
            }`}
          >
            <span>{store.toast.text}</span>
            <button
              type="button"
              onClick={store.dismissToast}
              className="text-xs underline opacity-80 hover:opacity-100 whitespace-nowrap"
            >
              إخفاء
            </button>
          </div>
        </div>
      )}

      {/* Mandatory Pending Rating Strip */}
      {pendingRatings.length > 0 && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-3">
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                لديك عملية مؤكدة بانتظار التقييم الإجباري (
                <strong>{pendingRatings[0].listingTitle}</strong>) قبل نشر أو تقديم عرض جديد.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRatingTargetConv(pendingRatings[0])}
              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 whitespace-nowrap"
            >
              قيّم الآن
            </button>
          </div>
        </div>
      )}

      {/* Initial Onboarding Automatic KYC Prompt */}
      {!store.profile.isVerified && activeTab !== 'admin' && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-3">
          <div
            data-testid="onboarding-kyc-banner"
            className="bg-white border border-emerald-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-800">
              <ShieldCheck className="w-4 h-4 text-[#0B6E4F] shrink-0" />
              <span>{siteContent.onboardingKycText}</span>
            </div>
            <button
              type="button"
              onClick={() => setKycModalOpen(true)}
              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold hover:bg-[#09583F] whitespace-nowrap"
            >
              توثيق تلقائي الآن
            </button>
          </div>
        </div>
      )}

      {/* Active Main Workspace */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {(activeTab === 'freight' || activeTab === 'empty_return') && (
          <>
            <RoleWorkspaceBar
              workspaceMode={workspaceMode}
              driverTruckType={store.profile.truckType}
              vipStatus={store.profile.vipStatus}
              onChangeWorkspaceMode={setWorkspaceMode}
              onQuickDriverReturnMode={() => setActiveTab('empty_return')}
              onQuickDriverMatchMyTruck={() => {
                setActiveTab('freight');
                setTruckFilter(store.profile.truckType || 'plateau');
              }}
              onQuickDriverNearby100={() => {
                setActiveTab('freight');
                setProximityRadiusKm(100);
              }}
              onQuickDriverPostReturn={() => {
                setActiveTab('empty_return');
                openPostModalWithKind('empty_return');
              }}
              onQuickWarehousePostFreight={() => {
                setActiveTab('freight');
                openPostModalWithKind('freight');
              }}
              onQuickWarehouseFrigo={() => {
                setActiveTab('freight');
                setTruckFilter('frigo');
              }}
              onQuickWarehouseLoaders={() => {
                setActiveTab('freight');
                setNeedsLoadersOnly(true);
              }}
              onQuickWarehouseSemi={() => {
                setActiveTab('freight');
                setTruckFilter('semi_remorque');
              }}
              onOpenVipModal={() => setVipModalOpen(true)}
            />

            <MarketplaceHero
              mode={activeKind}
              currentWilayaCode={store.profile.currentWilayaCode}
              nearbyCount={nearbyCount}
              isCloudMode={store.isCloudMode}
              canPostEmptyReturn={canUserPostEmptyReturn(store.profile.role)}
              siteContent={siteContent}
              onOpenPostModal={() => openPostModalWithKind()}
              onSwitchToEmptyReturn={() => setActiveTab('empty_return')}
              onOpenAuthModal={() => setAuthModalOpen(true)}
            />

            {activeTab === 'empty_return' && (
              <DriverReturnModePanel
                userRole={store.profile.role}
                currentWilayaCode={store.profile.currentWilayaCode}
                allListings={store.listings}
                onSelectListing={(listing) => setSelectedListing(listing)}
                onOpenFreightPost={() => {
                  setActiveTab('freight');
                  setPostModalOpen(true);
                }}
                onOpenEmptyReturnPost={() => setPostModalOpen(true)}
                onOpenProfile={() => setActiveTab('profile')}
              />
            )}

            <ProximityFilterBar
              currentWilayaCode={store.profile.currentWilayaCode}
              proximityRadiusKm={proximityRadiusKm}
              originFilter={originFilter}
              destinationFilter={destinationFilter}
              truckFilter={truckFilter}
              needsLoadersOnly={needsLoadersOnly}
              searchQuery={searchQuery}
              hasActiveFilters={hasActiveFilters}
              onChangeCurrentWilaya={(code) => void store.updateCurrentWilaya(code)}
              onChangeProximityRadius={setProximityRadiusKm}
              onChangeOriginFilter={setOriginFilter}
              onChangeDestinationFilter={setDestinationFilter}
              onChangeTruckFilter={setTruckFilter}
              onChangeNeedsLoadersOnly={setNeedsLoadersOnly}
              onChangeSearchQuery={setSearchQuery}
              onResetFilters={resetFilters}
            />

            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {activeTab === 'empty_return'
                    ? siteContent.feedEmptyReturnHeading
                    : siteContent.feedFreightHeading}
                </h2>
                <p className="text-xs text-slate-500 tabular-nums flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0B6E4F]" />
                  <span>
                    {formatArabicCount(visibleListings.length, 'listing')}{' '}
                    {proximityRadiusKm !== null
                      ? `ضمن محيط ${proximityRadiusKm} كم من ${formatWilayaLabel(store.profile.currentWilayaCode)}`
                      : 'عبر التراب الوطني'}
                  </span>
                </p>
              </div>

              {visibleListings.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                  <p className="font-display text-base font-bold text-slate-900">
                    لا توجد إعلانات مطابقة لخيارات البحث الحالية
                  </p>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    جرّب توسيع نطاق المسافة إلى «كل الجزائر» أو مسح الفلاتر، أو انشر طلبك الآن
                    ليصل للسائقين القريبين.
                  </p>
                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50"
                    >
                      عرض كل الولايات
                    </button>
                    <button
                      type="button"
                      onClick={() => setPostModalOpen(true)}
                      className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F]"
                    >
                      نشر إعلان جديد
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  data-testid="listings-grid"
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                >
                  {visibleListings.map((item) => (
                    <ListingCard
                      key={item.id}
                      listing={item}
                      onSelect={(l) => setSelectedListing(l)}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'messages' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="font-display text-2xl font-bold text-slate-900">
                المحادثات المحمية وتأكيد الاتفاقات
              </h1>
              <span className="text-xs text-slate-500">
                الهاتف مخفي افتراضياً حتى تضغط «مشاركة رقمي» أو تؤكد الاتفاق
              </span>
            </div>
            <ChatWorkspace
              conversations={store.conversations}
              activeConversationId={activeConversationId}
              currentUserId={store.currentUserId}
              userPhone={store.privateContact.phone}
              onSelectConversation={setActiveConversationId}
              onSendMessage={store.sendMessage}
              onSharePhone={store.sharePhoneInConversation}
              onConfirmDeal={store.confirmDeal}
              onOpenRating={(conv) => setRatingTargetConv(conv)}
              subscribeToMessages={store.subscribeToConversationMessages}
            />
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              ملفي الشخصي وإعدادات الحماية
            </h1>
            <ProfileView
              profile={store.profile}
              privateContact={store.privateContact}
              isCloudMode={store.isCloudMode}
              userEmail={store.firebaseUser?.email}
              ratings={store.ratings}
              onOpenAuthModal={() => setAuthModalOpen(true)}
              onOpenKycModal={() => setKycModalOpen(true)}
              onOpenVipModal={() => setVipModalOpen(true)}
              onOpenLegalModal={(tab) => setLegalModalTab(tab)}
              onLogout={() => void store.logout()}
              onSaveProfile={store.updateProfileSettings}
            />
          </div>
        )}

        {activeTab === 'admin' && (
          <AdminDashboard
            listings={store.listings}
            managedUsers={store.managedUsers}
            reports={store.reports}
            teamMembers={store.teamMembers}
            platformSettings={store.platformSettings}
            auditLogs={store.auditLogs}
            currentAdminMember={store.currentAdminMember}
            isCloudMode={store.isCloudMode}
            simulatedActorId={store.simulatedActorId}
            onSelectSimulatedActor={store.setSimulatedActorId}
            onAddTeamMember={store.addTeamMember}
            onUpdateTeamMember={store.updateTeamMember}
            onToggleTeamMemberStatus={store.toggleTeamMemberStatus}
            onRemoveTeamMember={store.removeTeamMember}
            onModerateListingStatus={store.moderateListingStatus}
            onDeleteListingAdmin={store.deleteListingAdmin}
            onUpdateUserVerification={store.updateUserVerification}
            onUpdateUserVip={store.updateUserVipStatus}
            onToggleUserSuspension={store.toggleUserSuspension}
            onResolveReport={store.resolveReport}
            onUpdatePlatformSettings={store.updatePlatformSettings}
          />
        )}
      </main>

      <Footer
        footerDisclaimer={siteContent.footerDisclaimer}
        onOpenLegalModal={(tab) => setLegalModalTab(tab)}
      />

      {/* Modals */}
      {postModalOpen && (
        <PostListingModal
          defaultKind={postModalDefaultKind ?? activeKind}
          defaultOriginWilaya={store.profile.currentWilayaCode}
          userRole={store.profile.role}
          pendingRatingConv={store.ratingGate.pendingConversation}
          listingDisclaimer={siteContent.listingDisclaimer}
          onClose={() => {
            setPostModalOpen(false);
            setPostModalDefaultKind(null);
          }}
          onSubmit={store.createListing}
          onOpenRating={(conv) => setRatingTargetConv(conv)}
        />
      )}

      {selectedListing && (
        <ListingDetailModal
          listing={selectedListing}
          isOwnListing={selectedListing.ownerId === store.currentUserId}
          pendingRatingConv={store.ratingGate.pendingConversation}
          publisherRatings={store.ratings.filter((r) => r.toUserId === selectedListing.ownerId)}
          listingDisclaimer={siteContent.listingDisclaimer}
          onClose={() => setSelectedListing(null)}
          onSubmitOffer={async (listing, price, note) => {
            const res = await store.submitOffer(listing, price, note);
            if (res.ok && res.conversationId) {
              setActiveConversationId(res.conversationId);
              setActiveTab('messages');
            }
            return res;
          }}
          onOpenReport={(listing) => {
            setSelectedListing(null);
            setReportTargetListing(listing);
          }}
          onOpenRating={(conv) => setRatingTargetConv(conv)}
        />
      )}

      {ratingTargetConv && (
        <MandatoryRatingModal
          conversation={ratingTargetConv}
          currentUserId={store.currentUserId}
          onClose={() => setRatingTargetConv(null)}
          onSubmitRating={store.submitMandatoryRating}
          onCancelDeal={store.cancelDealWithReason}
        />
      )}

      {reportTargetListing && (
        <ReportModal
          listing={reportTargetListing}
          onClose={() => setReportTargetListing(null)}
          onSubmit={store.submitReport}
        />
      )}

      {authModalOpen && (
        <AuthDisclaimerModal
          loading={store.authLoading}
          error={store.authError}
          onClose={() => setAuthModalOpen(false)}
          onConfirmGoogleLogin={store.signInWithGoogle}
          onProceedToAutoKyc={() => {
            if (!store.profile.isVerified) setKycModalOpen(true);
          }}
          onOpenLegalModal={(tab) => setLegalModalTab(tab)}
        />
      )}

      {kycModalOpen && (
        <KycVerificationModal
          profile={store.profile}
          autoKycEnabled={store.platformSettings.autoKycEnabled}
          onClose={() => setKycModalOpen(false)}
          onCompleteAutoKyc={store.completeAutoKycVerification}
          onEscalateManualReview={store.escalateKycManualReview}
        />
      )}

      {vipModalOpen && (
        <VipBetaModal
          vipStatus={store.profile.vipStatus}
          onClose={() => setVipModalOpen(false)}
        />
      )}

      {legalModalTab && (
        <LegalComplianceModal
          initialTab={legalModalTab}
          profile={store.profile}
          privateContact={store.privateContact}
          onClose={() => setLegalModalTab(null)}
          onNavigateToProfile={() => setActiveTab('profile')}
        />
      )}
    </div>
  );
}
