import React from "react";
import type { IconProps } from "@solar-icons/react-native";
import {
  AddIcon,
  AddSquareIcon,
  AltArrowLeftIcon,
  AltArrowRightIcon,
  AppleIcon,
  ArrowLeftIcon,
  BellIcon,
  BoltCircleIcon,
  BoltIcon,
  BookIcon,
  CalculatorIcon,
  CalendarDateIcon,
  CalendarIcon,
  CameraIcon,
  CardIcon,
  CaseIcon,
  ChatRoundIcon,
  ChatSquareIcon,
  CheckCircleIcon,
  CheckIcon,
  CheckSquareIcon,
  ClockCircleIcon,
  CloseCircleIcon,
  CloseIcon,
  CloudCrossIcon,
  CompassIcon,
  CopyIcon,
  BookmarkIcon,
  ChatRoundOffIcon,
  EyeClosedIcon,
  CupStarIcon,
  DangerCircleIcon,
  DocumentTextIcon,
  DumbbellLargeMinimalisticIcon,
  FireIcon,
  FlagIcon,
  FootprintsIcon,
  ForbiddenCircleIcon,
  GalleryAddIcon,
  GalleryIcon,
  GlobalIcon,
  GpsIcon,
  GraphUpIcon,
  HamburgerMenuIcon,
  HeartIcon,
  HelpIcon,
  Home2Icon,
  InboxIcon,
  InfoCircleIcon,
  LetterIcon,
  LinkIcon,
  ListIcon,
  LockKeyholeIcon,
  LoginIcon,
  LogoutIcon,
  MagnifierIcon,
  MapIcon,
  MapPointIcon,
  MaximizeSquareMinimalisticIcon,
  MedalRibbonStarIcon,
  MenuDotsIcon,
  MenuDotsVerticalIcon,
  MinusIcon,
  MoonIcon,
  PaperclipIcon,
  PauseIcon,
  PenIcon,
  PenNewSquareIcon,
  PhoneIcon,
  PlayIcon,
  PulseIcon,
  QrCodeIcon,
  QuestionCircleIcon,
  RefreshIcon,
  RestartIcon,
  Plane2Icon,
  SettingsIcon,
  ShieldCheckIcon,
  ShieldIcon,
  ShieldWarningIcon,
  ShopIcon,
  SmartphoneIcon,
  SquareTopUpIcon,
  StarIcon,
  StarsIcon,
  StationIcon,
  StopIcon,
  StopwatchIcon,
  SunIcon,
  TagIcon,
  TicketIcon,
  TrashBinMinimalisticIcon,
  TuningIcon,
  UndoLeftIcon,
  ReplyIcon,
  UndoLeftRoundIcon,
  UserCheckIcon,
  UserCrossIcon,
  UserIcon,
  UserMinusIcon,
  UserPlusIcon,
  UsersGroupRoundedIcon,
  VideocameraIcon,
  VolumeCrossIcon,
  VolumeLoudIcon,
  WalletIcon,
  WiFiOffIcon,
  WidgetIcon,
} from "@solar-icons/react-native/linear";
import {
  CheckCircleIcon as CheckCircle2Bold,
  HeartIcon as HeartBold,
  PauseIcon as PauseBold,
  PlayIcon as PlayBold,
  StarsIcon as SparklesBold,
  StopIcon as SquareBold,
  StarIcon as StarBold,
  BoltIcon as ZapBold,
  BookmarkIcon as BookmarkBold,
} from "@solar-icons/react-native/bold";

/** The app's icons: Solar by 480 Design (CC BY 4.0), linear style; one place maps each to its drawing.
 * Pass `fill` to an icon with a filled twin (heart, play, star, bookmark) to draw the bold version. */
export type AppIconProps = IconProps;
export type AppIcon = React.ComponentType<AppIconProps>;

const solid = (line: AppIcon, bold: AppIcon): AppIcon => {
  function FillableIcon({ fill, color, ...props }: AppIconProps) {
    const filled = typeof fill === "string" && fill !== "none" && fill !== "transparent";
    return filled
      ? React.createElement(bold, { ...props, color: fill })
      : React.createElement(line, { ...props, color });
  }
  return FillableIcon;
};

export const Activity: AppIcon = PulseIcon;
export const AlertCircle: AppIcon = DangerCircleIcon;
export const Apple: AppIcon = AppleIcon;
export const ArrowLeft: AppIcon = ArrowLeftIcon;
export const Award: AppIcon = MedalRibbonStarIcon;
export const Ban: AppIcon = ForbiddenCircleIcon;
export const Bell: AppIcon = BellIcon;
export const BookOpen: AppIcon = BookIcon;
export const Briefcase: AppIcon = CaseIcon;
export const Calculator: AppIcon = CalculatorIcon;
export const Calendar: AppIcon = CalendarIcon;
export const CalendarDays: AppIcon = CalendarDateIcon;
export const Camera: AppIcon = CameraIcon;
export const Check: AppIcon = CheckIcon;
export const CheckCircle2: AppIcon = solid(CheckCircleIcon, CheckCircle2Bold);
export const ChevronLeft: AppIcon = AltArrowLeftIcon;
export const ChevronRight: AppIcon = AltArrowRightIcon;
export const CircleCheck: AppIcon = CheckCircleIcon;
export const Clock: AppIcon = ClockCircleIcon;
export const CloudOff: AppIcon = CloudCrossIcon;
export const Compass: AppIcon = CompassIcon;
export const Copy: AppIcon = CopyIcon;
export const Bookmark: AppIcon = solid(BookmarkIcon, BookmarkBold);
export const MessageCircleOff: AppIcon = ChatRoundOffIcon;
export const EyeOff: AppIcon = EyeClosedIcon;
export const CreditCard: AppIcon = CardIcon;
export const Dumbbell: AppIcon = DumbbellLargeMinimalisticIcon;
export const ExternalLink: AppIcon = SquareTopUpIcon;
export const FileText: AppIcon = DocumentTextIcon;
export const Flag: AppIcon = FlagIcon;
export const Flame: AppIcon = FireIcon;
export const Footprints: AppIcon = FootprintsIcon;
export const Globe: AppIcon = GlobalIcon;
export const Grid: AppIcon = WidgetIcon;
export const Heart: AppIcon = solid(HeartIcon, HeartBold);
export const HelpCircle: AppIcon = QuestionCircleIcon;
export const Home: AppIcon = Home2Icon;
export const Image: AppIcon = GalleryIcon;
export const ImagePlus: AppIcon = GalleryAddIcon;
export const Inbox: AppIcon = InboxIcon;
export const Info: AppIcon = InfoCircleIcon;
export const LifeBuoy: AppIcon = HelpIcon;
export const Link2: AppIcon = LinkIcon;
export const List: AppIcon = ListIcon;
export const Lock: AppIcon = LockKeyholeIcon;
export const LogIn: AppIcon = LoginIcon;
export const LogOut: AppIcon = LogoutIcon;
export const Mail: AppIcon = LetterIcon;
export const Map: AppIcon = MapIcon;
export const MapPin: AppIcon = MapPointIcon;
export const Maximize2: AppIcon = MaximizeSquareMinimalisticIcon;
export const Menu: AppIcon = HamburgerMenuIcon;
export const MessageCircle: AppIcon = ChatRoundIcon;
export const MessageSquare: AppIcon = ChatSquareIcon;
export const Minus: AppIcon = MinusIcon;
export const Moon: AppIcon = MoonIcon;
export const MoreHorizontal: AppIcon = MenuDotsIcon;
export const MoreVertical: AppIcon = MenuDotsVerticalIcon;
export const Navigation: AppIcon = GpsIcon;
export const Paperclip: AppIcon = PaperclipIcon;
export const Pause: AppIcon = solid(PauseIcon, PauseBold);
export const PenSquare: AppIcon = PenNewSquareIcon;
export const Pencil: AppIcon = PenIcon;
export const Phone: AppIcon = PhoneIcon;
export const Play: AppIcon = solid(PlayIcon, PlayBold);
export const Plus: AppIcon = AddIcon;
export const PlusSquare: AppIcon = AddSquareIcon;
export const QrCode: AppIcon = QrCodeIcon;
export const Radio: AppIcon = StationIcon;
export const RefreshCw: AppIcon = RefreshIcon;
export const RotateCcw: AppIcon = UndoLeftRoundIcon;
export const RotateCw: AppIcon = RestartIcon;
export const Search: AppIcon = MagnifierIcon;
export const Send: AppIcon = Plane2Icon;
export const Settings: AppIcon = SettingsIcon;
export const Share2: AppIcon = Plane2Icon;
export const Shield: AppIcon = ShieldIcon;
export const ShieldAlert: AppIcon = ShieldWarningIcon;
export const ShieldCheck: AppIcon = ShieldCheckIcon;
export const SlidersHorizontal: AppIcon = TuningIcon;
export const Smartphone: AppIcon = SmartphoneIcon;
export const Sparkles: AppIcon = solid(StarsIcon, SparklesBold);
export const Square: AppIcon = solid(StopIcon, SquareBold);
export const SquareCheck: AppIcon = CheckSquareIcon;
export const Star: AppIcon = solid(StarIcon, StarBold);
export const Store: AppIcon = ShopIcon;
export const Sun: AppIcon = SunIcon;
export const Tag: AppIcon = TagIcon;
export const Ticket: AppIcon = TicketIcon;
export const Timer: AppIcon = StopwatchIcon;
export const Trash2: AppIcon = TrashBinMinimalisticIcon;
export const TrendingUp: AppIcon = GraphUpIcon;
export const Trophy: AppIcon = CupStarIcon;
export const Undo2: AppIcon = UndoLeftIcon;
export const Reply: AppIcon = ReplyIcon;
export const User: AppIcon = UserIcon;
export const UserCheck: AppIcon = UserCheckIcon;
export const UserMinus: AppIcon = UserMinusIcon;
export const UserPlus: AppIcon = UserPlusIcon;
export const UserRound: AppIcon = UserIcon;
export const UserX: AppIcon = UserCrossIcon;
export const Users: AppIcon = UsersGroupRoundedIcon;
export const Video: AppIcon = VideocameraIcon;
export const Volume2: AppIcon = VolumeLoudIcon;
export const VolumeX: AppIcon = VolumeCrossIcon;
export const Wallet: AppIcon = WalletIcon;
export const WifiOff: AppIcon = WiFiOffIcon;
export const X: AppIcon = CloseIcon;
export const XCircle: AppIcon = CloseCircleIcon;
export const Zap: AppIcon = solid(BoltIcon, ZapBold);
export const ZapOff: AppIcon = BoltCircleIcon;
