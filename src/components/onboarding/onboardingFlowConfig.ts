import WelcomeSlide from "@editor/components/onboarding/slides/WelcomeSlide";
import ProcessorIntroSlide from "@editor/components/onboarding/slides/ProcessorIntroSlide";
import DesktopInstallSlide from "@editor/components/onboarding/slides/DesktopInstallSlide";
import TourOverviewSlide from "@editor/components/onboarding/slides/TourOverviewSlide";
import { LicenseNotice } from "@editor/types/types";
import type {
  OSOption,
  ButtonDefinition as ButtonDefinitionBase,
  HeroDefinition as HeroDefinitionBase,
  SlideDefinition as SlideDefinitionBase,
} from "@editor/components/onboarding/onboardingSlideTypes";

export type { OSOption };

export type SlideId =
  | "welcome"
  | "processor-intro"
  | "desktop-install"
  | "tour-overview";

export type HeroType =
  | "rocket"
  | "dual-icon"
  | "shield"
  | "diamond"
  | "logo"
  | "lock"
  | "analytics";

export type ButtonAction =
  | "next"
  | "prev"
  | "close"
  | "complete-close"
  | "download-selected"
  | "security-next"
  | "launch-admin"
  | "launch-tools"
  | "launch-auto"
  | "open-processor"
  | "see-plans"
  | "skip-to-license"
  | "skip-tour"
  | "enable-analytics"
  | "disable-analytics";

export interface FlowState {
  selectedRole: "admin" | "user" | null;
}

export interface SlideFactoryParams {
  osLabel: string;
  osUrl: string;
  osOptions?: OSOption[];
  onDownloadUrlChange?: (url: string) => void;
  selectedRole: "admin" | "user" | null;
  onRoleSelect: (role: "admin" | "user" | null) => void;
  licenseNotice?: LicenseNotice;
  loginEnabled?: boolean;
  // First login params
  firstLoginUsername?: string;
  onPasswordChanged?: () => void;
  usingDefaultCredentials?: boolean;
  analyticsError?: string | null;
  analyticsLoading?: boolean;
  onMfaSetupComplete?: () => void;
}

export type HeroDefinition = HeroDefinitionBase<HeroType>;

export type ButtonDefinition = ButtonDefinitionBase<ButtonAction, FlowState>;

export type SlideDefinition = SlideDefinitionBase<
  SlideId,
  ButtonAction,
  FlowState,
  HeroType,
  SlideFactoryParams
>;

export const SLIDE_DEFINITIONS: Record<SlideId, SlideDefinition> = {
  welcome: {
    id: "welcome",
    createSlide: () => WelcomeSlide(),
    hero: { type: "rocket" },
    buttons: [
      {
        key: "welcome-next",
        type: "button",
        label: "onboarding.buttons.next",
        variant: "primary",
        group: "right",
        action: "next",
      },
    ],
  },
  "processor-intro": {
    id: "processor-intro",
    createSlide: () => ProcessorIntroSlide(),
    hero: { type: "diamond" },
    buttons: [
      {
        key: "processor-back",
        type: "icon",
        icon: "chevron-left",
        group: "left",
        action: "prev",
      },
      {
        key: "processor-skip",
        type: "button",
        label: "onboarding.buttons.skipForNow",
        variant: "secondary",
        group: "left",
        action: "next",
      },
      {
        key: "processor-open",
        type: "button",
        label: "onboarding.processorIntro.cta",
        variant: "primary",
        group: "right",
        action: "open-processor",
      },
    ],
  },
  "desktop-install": {
    id: "desktop-install",
    createSlide: ({ osLabel, osUrl, osOptions, onDownloadUrlChange }) =>
      DesktopInstallSlide({ osLabel, osUrl, osOptions, onDownloadUrlChange }),
    hero: { type: "dual-icon" },
    buttons: [
      {
        key: "desktop-back",
        type: "icon",
        icon: "chevron-left",
        group: "left",
        action: "prev",
      },
      {
        key: "desktop-skip",
        type: "button",
        label: "onboarding.buttons.skipForNow",
        variant: "secondary",
        group: "left",
        action: "next",
      },
      {
        key: "desktop-download",
        type: "button",
        label: "onboarding.buttons.download",
        variant: "primary",
        group: "right",
        action: "download-selected",
      },
    ],
  },
  "tour-overview": {
    id: "tour-overview",
    createSlide: () => TourOverviewSlide(),
    hero: { type: "rocket" },
    buttons: [
      {
        key: "tour-overview-back",
        type: "icon",
        icon: "chevron-left",
        group: "left",
        action: "prev",
      },
      {
        key: "tour-overview-skip",
        type: "button",
        label: "onboarding.buttons.skipForNow",
        variant: "secondary",
        group: "left",
        action: "skip-tour",
      },
      {
        key: "tour-overview-show",
        type: "button",
        label: "onboarding.buttons.showMeAround",
        variant: "primary",
        group: "right",
        action: "launch-tools",
      },
    ],
  },
};
