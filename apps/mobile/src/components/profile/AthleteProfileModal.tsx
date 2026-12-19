import React, { useState } from "react";
import { View, Text, TouchableOpacity, Image, ScrollView } from "react-native";
import { Modal } from "../common/Modal";
import { CheckCircle2, UserPlus, MessageSquare, Award, Grid, ArrowLeft, MoreHorizontal } from "lucide-react-native";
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

  if (!visible || !athlete) return null;

  const isFollowing = followedUserIds[athlete.userId] ?? false;
  const isSelf = athlete.userId === profile.id;
  const owner = { id: athlete.userId, name: athlete.name, username: athlete.username, avatar: athlete.avatar };
  const blocked = safety.isBlocked(athlete.userId);

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <ScrollView
        {...edgeBack}
        style={[styles.container, { backgroundColor: colors.bgScreen }]}
        contentContainerStyle={styles.content}
      >
        {/* COVER PHOTO & TOP BAR */}
        <View style={styles.coverContainer}>
          {athlete.coverUrl ? <Image source={{ uri: athlete.coverUrl }} style={styles.coverPhoto} /> : null}
          <View style={styles.coverOverlay} />
          <TouchableOpacity onPress={onClose} style={styles.backBtn}>
            <ArrowLeft size={20} color="#FFFFFF" />
            <Text style={styles.backBtnText}>Feed</Text>
          </TouchableOpacity>
          {!isSelf && (
            <TouchableOpacity
              onPress={() => setMenu(safety.actionsFor("USER", athlete.userId, owner))}
              style={styles.moreBtn}
              accessibilityRole="button"
              accessibilityLabel="More options"
            >
              <MoreHorizontal size={20} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>

        {/* PROFILE HEADER */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarRow}>
            <Avatar
              uri={athlete.avatar}
              name={athlete.name}
              size={84}
              style={[styles.avatar, { borderColor: colors.bgScreen }]}
            />
            <View style={styles.onlinePill}>
              <View style={styles.greenDot} />
              <Text style={styles.onlineText}>Member</Text>
            </View>
          </View>

          <View style={styles.nameRow}>
            <View style={styles.fullNameRow}>
              <Text style={[styles.fullName, { color: colors.textPrimary }]}>{athlete.name}</Text>
              {athlete.isVerified && <CheckCircle2 size={16} color="#38BDF8" fill="#38BDF8" />}
            </View>
            <Text style={[styles.username, { color: colors.textSecondary }]}>
              @{athlete.username}
              {athlete.specialty ? ` • ${athlete.specialty}` : ""}
            </Text>
            {athlete.bio ? <Text style={[styles.bioText, { color: colors.textPrimary }]}>{athlete.bio}</Text> : null}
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
              <TouchableOpacity
                onPress={() => requireAccount("follow people") && toggleFollow(athlete.userId)}
                style={[styles.followBtn, isFollowing && styles.followingBtn]}
                accessibilityRole="button"
                accessibilityState={{ selected: isFollowing }}
              >
                <UserPlus size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.followBtnText}>{isFollowing ? "Following" : "Follow"}</Text>
              </TouchableOpacity>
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

          {/* ATHLETIC STATS */}
          <View style={[styles.metricsRow, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
            <View style={styles.metricItem}>
              <Text style={[styles.metricVal, { color: colors.textPrimary }]}>{athlete.followersCount}</Text>
              <Text style={styles.metricLabel}>Followers</Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={[styles.metricVal, { color: colors.textPrimary }]}>{athlete.workoutsCount}</Text>
              <Text style={styles.metricLabel}>Workouts</Text>
            </View>
          </View>

          {/* TABS */}
          <View style={[styles.tabsHeader, { borderBottomColor: colors.borderColor }]}>
            <TouchableOpacity
              onPress={() => setActiveTab("grid")}
              style={[styles.tabItem, activeTab === "grid" && styles.tabItemActive]}
            >
              <Grid size={16} color={activeTab === "grid" ? "#D0007A" : "#71717A"} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setActiveTab("pr")}
              style={[styles.tabItem, activeTab === "pr" && styles.tabItemActive]}
            >
              <Award size={16} color={activeTab === "pr" ? "#D0007A" : "#71717A"} />
            </TouchableOpacity>
          </View>

          {/* TAB 1: PHOTO GRID */}
          {activeTab === "grid" && (
            <View style={styles.photoGrid}>
              {athlete.photos.length === 0 && (
                <Text style={[styles.noPhotos, { color: colors.textMuted }]}>No posts to show yet.</Text>
              )}
              {athlete.photos.map((url, i) => (
                <View key={i} style={styles.photoWrap}>
                  <Image source={{ uri: url }} style={styles.gridImg} />
                </View>
              ))}
            </View>
          )}

          {/* TAB 2: VERIFIED PR STAMP */}
          {activeTab === "pr" && (
            <View style={styles.prContainer}>
              {athlete.prStamp ? (
                <View style={[styles.prStampCard, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
                  <View style={styles.prStampHeader}>
                    <Text style={styles.prStampBadge}>Lift stamp • verified PR</Text>
                    <Award size={14} color="#10B981" />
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
      </ScrollView>
    </Modal>
  );
}
