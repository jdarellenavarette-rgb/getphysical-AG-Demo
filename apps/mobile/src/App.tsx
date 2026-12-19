import React, { useState, useEffect } from "react";
import { View, StyleSheet, StatusBar } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HeaderBar } from "./components/common/HeaderBar";
import { BottomBar, type MobileTab } from "./components/common/BottomBar";
import { SodiaFeed } from "./components/sodia/SodiaFeed";
import { CardsHub } from "./components/cards/CardsHub";
import { DiscoverView, toCheckoutRequest } from "./components/discover/DiscoverView";
import { FacilityDetailSheet } from "./components/discover/FacilityDetailSheet";
import { UniversalCheckoutModal } from "./components/common/UniversalCheckoutModal";
import { TrackHub } from "./components/track/TrackHub";
import { ProfileHub } from "./components/profile/ProfileHub";
import { StoryViewerModal } from "./components/sodia/StoryViewerModal";
import { CommentsBottomSheet } from "./components/sodia/CommentsBottomSheet";
import type { DMThread } from "./components/sodia/InboxView";
import { InboxModal } from "./components/sodia/InboxModal";
import { ActivityView } from "./components/sodia/ActivityView";
import { CreatePostModal } from "./components/sodia/CreatePostModal";
import { InstagramStoryCameraModal } from "./components/sodia/InstagramStoryCameraModal";
import { MenuDrawerModal } from "./components/common/MenuDrawerModal";
import { SettingsModal } from "./components/common/SettingsModal";
import { MyVenuesModal } from "./components/profile/MyVenuesModal";
import { MyCoachesModal } from "./components/profile/MyCoachesModal";
import { EventsModal } from "./components/discover/EventsModal";
import { ReportProblemModal } from "./components/common/ReportProblemModal";
import { WorkspaceModal } from "./components/business/WorkspaceModal";
import { usePersonSheet } from "./store/personSheetStore";
import { AthleteSheet } from "./components/profile/AthleteSheet";
import { SearchModal } from "./components/common/SearchModal";
import { athleteProfileFromPost } from "./lib/athleteProfile";
import { useEcosystemStore } from "./store/ecosystemStore";
import { useCrmMessagingStore } from "./store/crmMessagingStore";
import { CrmToastBanner } from "./components/common/CrmToastBanner";
import { useThemeStore } from "./theme/theme";
import type { FacilityRow, Workplace } from "sodia-core";
import { useCheckoutFlow } from "./hooks/useCheckoutFlow";
import { useRequireAccount } from "./hooks/useRequireAccount";
import { useNotificationTaps } from "./services/pushService";
import { useActivityFeed } from "./hooks/useActivityFeed";

export default function App() {
  const insets = useSafeAreaInsets();
  const [currentTab, setCurrentTab] = useState<MobileTab>("sodia");
  const [selectedFacilityForModal, setSelectedFacilityForModal] = useState<FacilityRow | null>(null);
  const { athlete: selectedAthlete, show: setSelectedAthlete } = usePersonSheet();
  const [storyOpenId, setStoryOpenId] = useState<string | null>(null);
  const [isStoryCameraOpen, setIsStoryCameraOpen] = useState(false);
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);
  const [isInboxOpen, setIsInboxOpen] = useState(false);
  const [activeChatThread, setActiveChatThread] = useState<DMThread | null>(null);
  const [isActivityOpen, setIsActivityOpen] = useState(false);
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMyVenuesOpen, setIsMyVenuesOpen] = useState(false);
  const [isMyCoachesOpen, setIsMyCoachesOpen] = useState(false);
  const [isEventsOpen, setIsEventsOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [openWorkplace, setOpenWorkplace] = useState<Workplace | null>(null);

  const { facilities, isGuest } = useEcosystemStore();
  const { colors } = useThemeStore();
  const requireAccount = useRequireAccount();
  const { initRealtimeSubscription, threads } = useCrmMessagingStore();

  // Subscribes to the user's inbox; the returned teardown removes the Realtime channel.
  useEffect(() => initRealtimeSubscription(), [initRealtimeSubscription]);
  useNotificationTaps({ onOpenMessages: () => setIsInboxOpen(true), onOpenActivity: () => setIsActivityOpen(true) });
  const hasUnseenActivity = useActivityFeed(!isGuest);

  const checkout = useCheckoutFlow(isGuest, () => setCurrentTab("cards"));
  const openCheckout = checkout.open; // A guest is asked to sign in before the actions below.
  const gated = (why: string, open: () => void) => () => void (requireAccount(why) && open());
  const openComposer = gated("share a post", () => setIsCreatePostOpen(true));
  const openStoryCamera = gated("share a story", () => setIsStoryCameraOpen(true));
  const openInbox = gated("send and read messages", () => setIsInboxOpen(true));

  return (
    <View style={[styles.screenContainer, { backgroundColor: colors.bgScreen }]}>
      {/* The status-bar area takes the header colour, so the header reads as one surface. */}
      <View style={{ height: insets.top, backgroundColor: colors.bgHeader }} />
      <StatusBar barStyle={colors.statusBarStyle} />

      <CrmToastBanner
        onPressToast={(threadId) => {
          const thread = threads.find((t) => t.id === threadId) || threads[0];
          if (thread) setActiveChatThread(thread);
          setIsInboxOpen(true);
        }}
      />

      <HeaderBar
        onOpenMenu={() => setIsMenuOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenActivity={() => setIsActivityOpen(true)}
        hasUnseenActivity={hasUnseenActivity}
        onOpenInbox={openInbox}
        onOpenSearch={() => setIsSearchOpen(true)}
        onPressLogo={() => setCurrentTab("sodia")}
      />

      <View style={styles.contentArea}>
        {currentTab === "sodia" && (
          <SodiaFeed
            onPressFacilityCTA={(id) => {
              const fac = facilities.find((f) => f.id === id);
              if (fac) setSelectedFacilityForModal(fac);
            }}
            onOpenCreatePost={openComposer}
            onOpenStoryCamera={openStoryCamera}
            onOpenStory={setStoryOpenId}
            onOpenComments={setCommentsPostId}
            onPressAuthor={(userId, name, avatar) => setSelectedAthlete(athleteProfileFromPost(userId, name, avatar))}
            onOpenEvents={() => setIsEventsOpen(true)}
          />
        )}
        {currentTab === "discover" && <DiscoverView onCheckoutItem={openCheckout} />}
        {currentTab === "cards" && <CardsHub onBrowseVenues={() => setCurrentTab("discover")} />}
        {currentTab === "track" && <TrackHub />}
        {currentTab === "profile" && <ProfileHub onBack={() => setCurrentTab("sodia")} onOpenMessages={openInbox} />}
      </View>

      <BottomBar currentTab={currentTab} onSelectTab={setCurrentTab} onPressCreate={openComposer} />

      <StoryViewerModal
        visible={storyOpenId !== null}
        initialStoryId={storyOpenId}
        onClose={() => setStoryOpenId(null)}
        onTapLocationTag={(facId) => {
          setStoryOpenId(null);
          const fac = facilities.find((f) => f.id === facId);
          if (fac) setSelectedFacilityForModal(fac);
        }}
      />

      <CommentsBottomSheet
        visible={commentsPostId !== null}
        postId={commentsPostId}
        onClose={() => setCommentsPostId(null)}
      />
      <CreatePostModal
        visible={isCreatePostOpen}
        onClose={() => setIsCreatePostOpen(false)}
        onOpenStoryCamera={openStoryCamera}
      />
      <InstagramStoryCameraModal visible={isStoryCameraOpen} onClose={() => setIsStoryCameraOpen(false)} />

      <InboxModal
        visible={isInboxOpen}
        thread={activeChatThread}
        onSelectThread={setActiveChatThread}
        onClose={() => setIsInboxOpen(false)}
      />

      <ActivityView
        visible={isActivityOpen}
        onBack={() => setIsActivityOpen(false)}
        onOpenPost={(postId) => {
          setIsActivityOpen(false);
          setCommentsPostId(postId);
        }}
        onOpenPerson={(userId, name, avatar) => {
          setIsActivityOpen(false);
          setSelectedAthlete(athleteProfileFromPost(userId, name, avatar));
        }}
        onOpenCoaches={() => {
          setIsActivityOpen(false);
          setIsMyCoachesOpen(true);
        }}
      />

      <MenuDrawerModal
        visible={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onSelectFeed={() => setCurrentTab("sodia")}
        onSelectDiscover={() => setCurrentTab("discover")}
        onSelectTrack={() => setCurrentTab("track")}
        onSelectCards={() => setCurrentTab("cards")}
        onSelectProfile={() => setCurrentTab("profile")}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <SettingsModal
        visible={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onOpenMyVenues={() => setIsMyVenuesOpen(true)}
        onOpenMyCoaches={() => setIsMyCoachesOpen(true)}
        onReportProblem={() => setIsReportOpen(true)}
        onOpenWorkplace={setOpenWorkplace}
      />
      <MyCoachesModal visible={isMyCoachesOpen} onClose={() => setIsMyCoachesOpen(false)} />
      <EventsModal visible={isEventsOpen} onClose={() => setIsEventsOpen(false)} />
      <ReportProblemModal visible={isReportOpen} onClose={() => setIsReportOpen(false)} />
      <WorkspaceModal workplace={openWorkplace} onClose={() => setOpenWorkplace(null)} />
      <MyVenuesModal
        visible={isMyVenuesOpen}
        onClose={() => setIsMyVenuesOpen(false)}
        onFindVenue={() => {
          setIsMyVenuesOpen(false);
          setCurrentTab("discover");
        }}
      />

      <FacilityDetailSheet
        facility={selectedFacilityForModal}
        visible={!!selectedFacilityForModal}
        onClose={() => setSelectedFacilityForModal(null)}
        onSelectPass={(passOpt, fac) => {
          setSelectedFacilityForModal(null);
          openCheckout(toCheckoutRequest(passOpt, fac));
        }}
      />

      <AthleteSheet
        athlete={selectedAthlete}
        onClose={() => setSelectedAthlete(null)}
        onOpenChat={(thread) => {
          setActiveChatThread(thread);
          setIsInboxOpen(true);
        }}
      />
      <SearchModal
        visible={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onOpenPerson={(p) => {
          setIsSearchOpen(false);
          setSelectedAthlete(athleteProfileFromPost(p.id, p.name, p.avatar_url));
        }}
        onOpenPlace={(f) => {
          setIsSearchOpen(false);
          setSelectedFacilityForModal(f);
        }}
      />

      <UniversalCheckoutModal
        item={checkout.item}
        visible={!!checkout.item}
        onClose={() => openCheckout(null)}
        onConfirm={checkout.handleConfirm}
        error={checkout.error}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: { flex: 1 },
  contentArea: { flex: 1 },
});
