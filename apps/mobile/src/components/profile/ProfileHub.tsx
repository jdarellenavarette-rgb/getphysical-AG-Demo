import React, { useState } from "react";
import { View, Text, TouchableOpacity, Image, ScrollView } from "react-native";
import {
  Award,
  Shield,
  MessageSquare,
  QrCode,
  ArrowLeft,
  Grid,
  Activity,
  ChevronRight,
  Pencil,
} from "../../theme/icons";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useThemeStore } from "../../theme/theme";
import { SATIN_INK } from "../../theme/brand";
import { useTrackingStore } from "../../store/trackingStore";
import { useFeedStore } from "../../store/feedStore";
import { Avatar } from "../common/Avatar";
import { NasmBiometricsModal } from "./NasmBiometricsModal";
import { MyQrModal } from "./MyQrModal";
import { styles } from "./ProfileHub.styles";
import { PassesTab, PersonalBestsTab } from "./ProfileTabs";
import { useBreakpoint } from "../../hooks/useBreakpoint";
import { useProfileSummary } from "../../hooks/useProfileSummary";
import { ProfileDetails } from "./ProfileDetails";
import { FriendsModal } from "./FriendsModal";
import { EditProfileModal } from "./EditProfileModal";
import { PhotoViewer } from "./PhotoViewer";
import { usePersonSheet } from "../../store/personSheetStore";
import { athleteProfileFromPost } from "../../lib/athleteProfile";
import { Refreshable } from "../common/Refreshable";

interface ProfileHubProps {
  onBack?: () => void;
  onOpenMessages?: () => void;
}

/** The signed-in person's own profile. Everything shown comes from their account. */
export function ProfileHub({ onBack, onOpenMessages }: ProfileHubProps) {
  const { profile, passes } = useEcosystemStore();
  const { colors } = useThemeStore();
  const { userBiometrics, hasSetBiometrics, liftSessions, moveActivities } = useTrackingStore();
  const { posts } = useFeedStore();
  const [activeTab, setActiveTab] = useState<"grid" | "trophy" | "locker">("grid");
  const [isMyQrOpen, setIsMyQrOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [isNasmOpen, setIsNasmOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isFriendsOpen, setIsFriendsOpen] = useState(false);
  const { summary, reload } = useProfileSummary(profile.id);
  const openPerson = usePersonSheet((state) => state.show);
  // Beside the sidebar on a tablet or computer, there is no need for a way back to the feed.
  const wide = useBreakpoint() !== "phone";

  const fullName = `${profile.first_name ?? ""} ${profile.last_name ?? ""}`.trim() || "Guest";
  const myPhotos = posts
    .filter((p) => p.user_id === profile.id && p.media_url && (p.stamp as { type?: string } | null)?.type !== "reel")
    .map((p) => p.media_url as string);
  const personalBests = liftSessions.filter((session) => session.isPR);
  const stats = [
    { label: "Posts", value: summary?.posts ?? myPhotos.length },
    { label: "Workouts", value: liftSessions.length + moveActivities.length },
    { label: "Personal bests", value: personalBests.length },
  ];

  return (
    <Refreshable onRefresh={() => Promise.all([reload(), useFeedStore.getState().refresh()])}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.bgScreen }]}
        contentContainerStyle={{ paddingBottom: 110 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.coverContainer, { backgroundColor: colors.bgCardSecondary }]}>
          {profile.cover_url ? <Image source={{ uri: profile.cover_url }} style={styles.coverPhoto} /> : null}
          {onBack && !wide && (
            <TouchableOpacity
              onPress={onBack}
              style={styles.backButtonPill}
              accessibilityRole="button"
              accessibilityLabel="Back to feed"
            >
              <ArrowLeft size={16} color="#FAFAFA" />
              <Text style={styles.backButtonText}>Feed</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.profileHeader}>
          <View style={styles.avatarRow}>
            <Avatar
              uri={profile.avatar_url}
              name={fullName}
              size={84}
              style={[styles.avatar, { borderColor: colors.bgScreen }]}
            />
          </View>

          <View style={styles.nameRow}>
            <Text style={[styles.fullName, { color: colors.textPrimary }]}>{fullName}</Text>
            <Text style={[styles.username, { color: colors.textSecondary }]}>@{profile.username}</Text>
            <ProfileDetails
              summary={{
                id: profile.id,
                bio: profile.bio,
                city: profile.city,
                website_url: profile.website_url,
                sports: profile.sports,
                friends: summary?.friends,
                followers: summary?.followers,
                following: summary?.following,
              }}
              onOpenFriends={() => setIsFriendsOpen(true)}
            />
          </View>

          <View style={styles.actionBtnRow}>
            <TouchableOpacity
              onPress={() => setIsMyQrOpen(true)}
              style={styles.primaryActionBtn}
              accessibilityRole="button"
              accessibilityLabel="Show my QR code"
            >
              <QrCode size={15} color={SATIN_INK} style={{ marginRight: 6 }} />
              <Text style={styles.primaryActionText}>My QR</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setIsEditOpen(true)}
              style={[styles.secondaryActionBtn, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
              accessibilityRole="button"
            >
              <Pencil size={15} color={colors.textPrimary} style={{ marginRight: 6 }} />
              <Text style={[styles.secondaryActionText, { color: colors.textPrimary }]}>Edit profile</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onOpenMessages}
              style={[styles.iconActionBtn, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
              accessibilityRole="button"
              accessibilityLabel="Messages"
            >
              <MessageSquare size={17} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <View style={[styles.metricsRow, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
            {stats.map((stat) => (
              <View key={stat.label} style={styles.metricItem}>
                <Text style={[styles.metricVal, { color: colors.textPrimary }]}>{stat.value.toLocaleString()}</Text>
                <Text style={styles.metricLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            onPress={() => setIsNasmOpen(true)}
            style={[styles.nasmBanner, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
            accessibilityRole="button"
          >
            <View style={styles.nasmBannerLeft}>
              <Activity size={16} color={colors.textPrimary} />
              <View>
                <Text style={[styles.nasmBannerTitle, { color: colors.textPrimary }]}>
                  {hasSetBiometrics
                    ? `${userBiometrics.heightCm} cm • ${userBiometrics.weightKg} kg • ${userBiometrics.goal.replace("_", " ")}`
                    : "Set up your body metrics"}
                </Text>
                <Text style={[styles.nasmBannerSub, { color: colors.textMuted }]}>
                  {hasSetBiometrics
                    ? `BMR ${userBiometrics.bmr} • TDEE ${userBiometrics.tdee} kcal • BMI ${userBiometrics.bmi}`
                    : "Height, weight and goal set your daily calorie and macro targets."}
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={[styles.tabsHeader, { borderBottomColor: colors.borderColor }]}>
            {(
              [
                { id: "grid", label: "Photos", Icon: Grid },
                { id: "trophy", label: "Personal bests", Icon: Award },
                { id: "locker", label: "Passes", Icon: Shield },
              ] as const
            ).map(({ id, label, Icon }) => (
              <TouchableOpacity
                key={id}
                onPress={() => setActiveTab(id)}
                style={[styles.tabItem, activeTab === id && styles.tabItemActive]}
                accessibilityRole="tab"
                accessibilityLabel={label}
                accessibilityState={{ selected: activeTab === id }}
              >
                <Icon size={16} color={activeTab === id ? colors.textPrimary : "#71717A"} />
              </TouchableOpacity>
            ))}
          </View>

          {activeTab === "grid" &&
            (myPhotos.length === 0 ? (
              <View style={styles.emptyLocker}>
                <Text style={[styles.emptyLockerText, { color: colors.textMuted }]}>
                  No photos yet. Posts you share with a photo appear here.
                </Text>
              </View>
            ) : (
              <View style={styles.photoGrid}>
                {myPhotos.map((photo, i) => (
                  <TouchableOpacity
                    key={`${photo}_${i}`}
                    onPress={() => setSelectedPhoto(photo)}
                    style={styles.gridPhotoWrap}
                    accessibilityRole="imagebutton"
                  >
                    <Image source={{ uri: photo }} style={styles.gridPhoto} />
                  </TouchableOpacity>
                ))}
              </View>
            ))}

          {activeTab === "trophy" && <PersonalBestsTab sessions={personalBests} />}
          {activeTab === "locker" && <PassesTab passes={passes} />}
        </View>

        <PhotoViewer uri={selectedPhoto} onClose={() => setSelectedPhoto(null)} />
        <NasmBiometricsModal visible={isNasmOpen} onClose={() => setIsNasmOpen(false)} />
        <MyQrModal visible={isMyQrOpen} onClose={() => setIsMyQrOpen(false)} />
        <EditProfileModal
          visible={isEditOpen}
          onClose={() => {
            setIsEditOpen(false);
            void reload();
          }}
        />
        <FriendsModal
          userId={isFriendsOpen ? profile.id : null}
          name={fullName}
          own
          onClose={() => {
            setIsFriendsOpen(false);
            void reload();
          }}
          onOpenPerson={(person) => {
            setIsFriendsOpen(false);
            openPerson(athleteProfileFromPost(person.id, person.name, person.avatar_url));
          }}
        />
      </ScrollView>
    </Refreshable>
  );
}
