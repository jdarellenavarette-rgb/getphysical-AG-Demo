import React, { useState } from "react";
import { View, Text, TouchableOpacity, Image, ScrollView } from "react-native";
import { Modal } from "../common/Modal";
import {
  CheckCircle2,
  UserPlus,
  UserMinus,
  MessageSquare,
  Award,
  Grid,
  ArrowLeft,
  MoreHorizontal,
} from "../../theme/icons";
import { useThemeStore } from "../../theme/theme";
import { useEcosystemStore } from "../../store/ecosystemStore";
import { useFeedStore } from "../../store/feedStore";
import { Avatar } from "../common/Avatar";
import { useRequireAccount } from "../../hooks/useRequireAccount";
import { useEdgeSwipeBack } from "../../hooks/useDismissGestures";
import { styles } from "./AthleteProfileModal.styles";
import { ActionMenu, type MenuAction } from "../safety/ActionMenu";
import { ReportSheetHost } from "../safety/ReportSheet";
import { useSafetyActions } from "../../hooks/useSafetyActions";
import { useProfileSummary } from "../../hooks/useProfileSummary";
import { FriendButton } from "./FriendButton";
import { ProfileDetails } from "./ProfileDetails";
import { FriendsModal } from "./FriendsModal";
import { PhotoViewer } from "./PhotoViewer";
import { usePersonSheet } from "../../store/personSheetStore";
import { athleteProfileFromPost } from "../../lib/athleteProfile";
import { Refreshable } from "../common/Refreshable";

export interface AthleteProfileData {
  userId: string;
  name: string;
  username: string;
  avatar: string;
  coverUrl?: string;
  bio: string;
  specialty: string;
  isVerified?: boolean;
  followersCount: string;
  workoutsCount: string;
  prStamp?: { title: string; metric: string; venue: string };
  photos: string[];
}

interface AthleteProfileModalProps {
  visible: boolean;
  athlete: AthleteProfileData | null;
  onClose: () => void;
  onMessageAthlete?: (athlete: AthleteProfileData) => void;
}

export function AthleteProfileModal({ visible, athlete, onClose, onMessageAthlete }: AthleteProfileModalProps) {
  const { colors } = useThemeStore();
  const edgeBack = useEdgeSwipeBack(() => onClose());
  const { profile } = useEcosystemStore();
  const { followedUserIds, toggleFollow } = useFeedStore();
  const requireAccount = useRequireAccount();
  const [activeTab, setActiveTab] = useState<"grid" | "pr">("grid");
  const safety = useSafetyActions("profile");
  const [menu, setMenu] = useState<MenuAction[] | null>(null);
  const { summary, setSummary, reload } = useProfileSummary(visible ? athlete?.userId : null);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const openPerson = usePersonSheet((state) => state.show);

  if (!visible || !athlete) return null;

  const isFollowing = followedUserIds[athlete.userId] ?? false;
  const isSelf = athlete.userId === profile.id;
  const owner = { id: athlete.userId, name: athlete.name, username: athlete.username, avatar: athlete.avatar };
  const blocked = safety.isBlocked(athlete.userId);
  const tabLine = { borderBottomColor: colors.accent };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <Refreshable onRefresh={reload}>
        <ScrollView
          {...edgeBack}
          style={[styles.container, { backgroundColor: colors.bgScreen }]}
          contentContainerStyle={styles.content}
        >
          <View style={styles.coverContainer}>
            {(summary?.cover_url ?? athlete.coverUrl) ? (
              <Image source={{ uri: summary?.cover_url ?? athlete.coverUrl }} style={styles.coverPhoto} />
            ) : null}
            <View style={styles.coverOverlay} />
            <TouchableOpacity onPress={onClose} style={styles.backBtn}>
              <ArrowLeft size={20} color="#FFFFFF" />
              <Text style={styles.backBtnText}>Feed</Text>
            </TouchableOpacity>
            {!isSelf && (
              <TouchableOpacity
                onPress={() =>
                  setMenu([
                    {
                      label: isFollowing ? `Unfollow ${athlete.name}` : `Follow ${athlete.name}`,
                      Icon: isFollowing ? UserMinus : UserPlus,
                      onPress: () => requireAccount("follow people") && toggleFollow(athlete.userId),
                    },
                    ...safety.actionsFor("USER", athlete.userId, owner),
                  ])
                }
                style={styles.moreBtn}
                accessibilityRole="button"
                accessibilityLabel="More options"
              >
                <MoreHorizontal size={20} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.profileHeader}>
            <View style={styles.avatarRow}>
              <Avatar
                uri={summary?.avatar_url ?? athlete.avatar}
                name={athlete.name}
                size={84}
                style={[styles.avatar, { borderColor: colors.bgScreen }]}
              />
            </View>

            <View style={styles.nameRow}>
              <View style={styles.fullNameRow}>
                <Text style={[styles.fullName, { color: colors.textPrimary }]}>{athlete.name}</Text>
                {athlete.isVerified && <CheckCircle2 size={16} color={colors.accent} fill={colors.accent} />}
              </View>
              <Text style={[styles.username, { color: colors.textSecondary }]}>
                @{summary?.username ?? athlete.username}
                {athlete.specialty ? ` • ${athlete.specialty}` : ""}
              </Text>
              <ProfileDetails
                summary={summary ?? { bio: athlete.bio, city: null, website_url: null, sports: null }}
                onOpenFriends={() => setFriendsOpen(true)}
              />
            </View>

            {/* DUAL ACTION BUTTONS (not on your own profile) */}
            {!isSelf && blocked && (
              <View style={styles.actionBtnRow}>
                <Text style={[styles.blockedNote, { color: colors.textMuted }]}>You blocked {athlete.name}.</Text>
                <TouchableOpacity
                  onPress={() => safety.unblock(owner)}
                  style={[styles.msgBtn, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
                  accessibilityRole="button"
                >
                  <Text style={[styles.msgBtnText, { color: colors.textPrimary }]}>Unblock</Text>
                </TouchableOpacity>
              </View>
            )}
            {!isSelf && !blocked && (
              <View style={styles.actionBtnRow}>
                <FriendButton
                  userId={athlete.userId}
                  name={athlete.name}
                  state={summary?.friendship ?? "NONE"}
                  onChange={(friendship) => summary && setSummary({ ...summary, friendship })}
                />
                <TouchableOpacity
                  onPress={() => {
                    onClose();
                    onMessageAthlete?.(athlete);
                  }}
                  style={[styles.msgBtn, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
                >
                  <MessageSquare size={15} color={colors.textPrimary} style={{ marginRight: 6 }} />
                  <Text style={[styles.msgBtnText, { color: colors.textPrimary }]}>Message</Text>
                </TouchableOpacity>
              </View>
            )}

            {summary && !summary.can_view ? (
              <Text style={[styles.noPhotos, { color: colors.textMuted }]}>
                This profile is private. Follow {athlete.name} to see their posts.
              </Text>
            ) : null}

            <View style={[styles.tabsHeader, { borderBottomColor: colors.borderColor }]}>
              <TouchableOpacity
                onPress={() => setActiveTab("grid")}
                style={[styles.tabItem, activeTab === "grid" && styles.tabItemActive, tabLine]}
              >
                <Grid size={16} color={activeTab === "grid" ? colors.accent : colors.textMuted} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setActiveTab("pr")}
                style={[styles.tabItem, activeTab === "pr" && styles.tabItemActive, tabLine]}
              >
                <Award size={16} color={activeTab === "pr" ? colors.accent : colors.textMuted} />
              </TouchableOpacity>
            </View>

            {activeTab === "grid" && summary?.can_view !== false && (
              <View style={styles.photoGrid}>
                {athlete.photos.length === 0 && (
                  <Text style={[styles.noPhotos, { color: colors.textMuted }]}>No posts to show yet.</Text>
                )}
                {athlete.photos.map((url, i) => (
                  <TouchableOpacity
                    key={i}
                    style={styles.photoWrap}
                    onPress={() => setViewing(url)}
                    accessibilityRole="imagebutton"
                  >
                    <Image source={{ uri: url }} style={styles.gridImg} />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {activeTab === "pr" && (
              <View style={styles.prContainer}>
                {athlete.prStamp ? (
                  <View
                    style={[styles.prStampCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}
                  >
                    <View style={styles.prStampHeader}>
                      <Text style={[styles.prStampBadge, { color: colors.textMuted }]}>Lift stamp • verified PR</Text>
                      <Award size={14} color={colors.textMuted} />
                    </View>
                    <Text style={[styles.prMetric, { color: colors.textPrimary }]}>{athlete.prStamp.metric}</Text>
                    <Text style={[styles.prTitle, { color: colors.textSecondary }]}>
                      {athlete.prStamp.title} • {athlete.prStamp.venue}
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.noPhotos, { color: colors.textMuted }]}>No verified personal bests yet.</Text>
                )}
              </View>
            )}
          </View>
          <ActionMenu actions={menu} onClose={() => setMenu(null)} />
          <ReportSheetHost scope="profile" />
          <PhotoViewer uri={viewing} onClose={() => setViewing(null)} />
          <FriendsModal
            userId={friendsOpen ? athlete.userId : null}
            name={athlete.name}
            onClose={() => setFriendsOpen(false)}
            onOpenPerson={(person) => {
              setFriendsOpen(false);
              openPerson(athleteProfileFromPost(person.id, person.name, person.avatar_url));
            }}
          />
        </ScrollView>
      </Refreshable>
    </Modal>
  );
}
