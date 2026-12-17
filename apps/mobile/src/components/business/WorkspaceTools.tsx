import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { CalendarDays, QrCode, Users } from "lucide-react-native";
import type { CoachRosterRow, OrganizerEventRow, TodayCourtBooking, Workplace } from "sodia-core";
import { useThemeStore } from "../../theme/theme";
import { useLoaded } from "../../hooks/useLoaded";
import { loadCoachRoster, loadOrganizerEvents, loadTodayCourtBookings } from "../../services/workspaceService";
import { formatDayTime, formatTime } from "../../lib/manilaTime";
import { formatPhp } from "../../lib/passDisplay";
import { formatTimeAgo } from "../../services/messagingService";
import { QrScannerModal } from "../cards/QrScannerModal";
import { LoadedList } from "./LoadedList";
import { WorkspaceRow } from "./WorkspaceRow";

function ListHeading({ children }: { children: string }) {
  const { colors } = useThemeStore();
  return <Text style={[styles.heading, { color: colors.textMuted }]}>{children}</Text>;
}

/** GymDash: check members in at the door by scanning their pass. */
export function GymDeskTools() {
  const { colors } = useThemeStore();
  const [scanning, setScanning] = useState(false);
  return (
    <View style={styles.pad}>
      <QrScannerModal visible={scanning} onClose={() => setScanning(false)} title="Member check-in" />
      <View style={[styles.card, { backgroundColor: colors.bgCard, borderColor: colors.borderColor }]}>
        <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Front-desk check-in</Text>
        <Text style={[styles.cardBody, { color: colors.textMuted }]}>
          Scan a member's pass to check them in. The result shows right after each scan.
        </Text>
        <TouchableOpacity
          onPress={() => setScanning(true)}
          style={[styles.primary, { backgroundColor: colors.accent }]}
          accessibilityRole="button"
        >
          <QrCode size={16} color="#FFFFFF" />
          <Text style={styles.primaryText}>Scan a pass</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/** Clubdash: today's court bookings, so the desk knows who is coming. */
export function ClubTodayList({ workplace }: { workplace: Workplace }) {
  const { state, refresh } = useLoaded(() => loadTodayCourtBookings(workplace.facilityId), workplace.facilityId, true);
  return (
    <LoadedList<TodayCourtBooking>
      state={state}
      onRefresh={refresh}
      keyExtractor={(booking) => booking.id}
      renderItem={(booking) => (
        <WorkspaceRow
          title={booking.booked_for}
          detail={`${booking.facility_spaces?.name ?? "Court"} · ${formatTime(booking.starts_at)} – ${formatTime(booking.ends_at)}`}
          aside={booking.price_php !== null ? formatPhp(booking.price_php) : undefined}
        />
      )}
      header={<ListHeading>TODAY'S BOOKINGS</ListHeading>}
      empty={{
        icon: CalendarDays,
        title: "No bookings today",
        body: "Bookings made at the desk or in the app show here.",
      }}
    />
  );
}

/** CoachDash: clients, with when each last trained, and invitations still waiting. */
export function CoachClientsList() {
  const { state, refresh } = useLoaded(loadCoachRoster, "roster", true);
  return (
    <LoadedList<CoachRosterRow>
      state={state}
      onRefresh={refresh}
      keyExtractor={(client) => client.client_id}
      renderItem={(client) => (
        <WorkspaceRow
          title={client.name}
          detail={
            client.status === "PENDING"
              ? "Invitation waiting for an answer"
              : client.last_workout_at
                ? `Last trained ${formatTimeAgo(client.last_workout_at).toLowerCase()}`
                : "Nothing logged yet"
          }
          aside={client.status === "ACTIVE" ? `${client.workouts_7d ?? 0} this week` : undefined}
        />
      )}
      header={<ListHeading>CLIENTS</ListHeading>}
      empty={{
        icon: Users,
        title: "No clients yet",
        body: "Invite a client by their username in CoachDash on the web. They accept in their app.",
      }}
    />
  );
}

/** Organizer Pro: events that have not ended, with how many signed up and arrived. */
export function OrganizerEventsList({ workplace }: { workplace: Workplace }) {
  const { state, refresh } = useLoaded(() => loadOrganizerEvents(workplace.facilityId), workplace.facilityId, true);
  return (
    <LoadedList<OrganizerEventRow>
      state={state}
      onRefresh={refresh}
      keyExtractor={(event) => event.id}
      renderItem={(event) => (
        <WorkspaceRow
          title={event.status === "DRAFT" ? `${event.title} (draft)` : event.title}
          detail={formatDayTime(event.starts_at)}
          aside={`${event.registered}${event.capacity !== null ? `/${event.capacity}` : ""} signed up`}
        />
      )}
      header={<ListHeading>UPCOMING EVENTS</ListHeading>}
      empty={{ icon: CalendarDays, title: "No upcoming events", body: "Create an event in Organizer Pro on the web." }}
    />
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16 },
  heading: { fontSize: 10, fontWeight: "800", letterSpacing: 0.8, marginBottom: 10 },
  card: { borderRadius: 14, padding: 14, borderWidth: 1 },
  cardTitle: { fontSize: 14, fontWeight: "800" },
  cardBody: { fontSize: 12, marginTop: 4, lineHeight: 17 },
  primary: {
    marginTop: 12,
    minHeight: 48,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  primaryText: { color: "#FFFFFF", fontWeight: "800" },
});
