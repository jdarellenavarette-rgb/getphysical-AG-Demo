import { Ban, Flag, UserCheck } from "lucide-react-native";
import type { ReportKind } from "sodia-core";
import type { MenuAction } from "../components/safety/ActionMenu";
import { showAlert } from "../lib/alerts";
import { useBlockStore } from "../store/blockStore";
import { useReportStore, type ReportScope } from "../store/reportStore";
import { useRequireAccount } from "./useRequireAccount";

export interface SafetyOwner {
  id: string;
  name: string;
  username?: string | null;
  avatar?: string;
}

/** Report and block, as menu actions, for something someone posted or sent (or for the person). */
export function useSafetyActions(scope: ReportScope) {
  const blocked = useBlockStore((state) => state.blocked);
  const requireAccount = useRequireAccount();

  const report = (kind: ReportKind, targetId: string, owner?: SafetyOwner) => {
    if (!requireAccount("report something")) return;
    useReportStore.getState().open({ scope, kind, targetId, owner });
  };

  const confirmBlock = (owner: SafetyOwner, onBlocked?: () => void) => {
    if (!requireAccount("block someone")) return;
    showAlert(
      `Block ${owner.name}?`,
      "You won't see each other's posts, stories or comments, and neither of you can follow or message the other. They aren't told.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Block",
          style: "destructive",
          onPress: () => {
            void useBlockStore
              .getState()
              .block({ id: owner.id, name: owner.name, username: owner.username ?? null, avatar: owner.avatar ?? "" })
              .then((error) => (error ? showAlert("Not blocked", error) : onBlocked?.()));
          },
        },
      ],
    );
  };

  const unblock = (owner: SafetyOwner) => {
    void useBlockStore
      .getState()
      .unblock(owner.id)
      .then((error) => error && showAlert("Still blocked", error));
  };

  /** "Report …" and "Block …" (or "Unblock …") for one item and whose it is. */
  const actionsFor = (kind: ReportKind, targetId: string, owner: SafetyOwner, onBlocked?: () => void): MenuAction[] => {
    const isBlocked = blocked.some((p) => p.id === owner.id);
    const noun = kind === "USER" ? owner.name : kind.toLowerCase();
    return [
      { label: `Report ${noun}`, Icon: Flag, danger: true, onPress: () => report(kind, targetId, owner) },
      isBlocked
        ? { label: `Unblock ${owner.name}`, Icon: UserCheck, onPress: () => unblock(owner) }
        : { label: `Block ${owner.name}`, Icon: Ban, danger: true, onPress: () => confirmBlock(owner, onBlocked) },
    ];
  };

  return { report, confirmBlock, unblock, actionsFor, isBlocked: (id: string) => blocked.some((p) => p.id === id) };
}
