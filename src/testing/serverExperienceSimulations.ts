import type { AppConfig } from "@editor/contexts/AppConfigContext";

interface SimulationScenario {
  label: string;
  appConfig: AppConfig;
}

const DEV_TESTING_MODE = false;
const SIMULATION_INDEX = 0;

const BASE_NO_LOGIN_CONFIG: AppConfig = {
  enableAnalytics: true,
  appVersion: "3.5.0",
  serverCertificateEnabled: false,
  enableAlphaFunctionality: false,
  serverPort: 8080,
  premiumEnabled: false,
  runningProOrHigher: false,
  runningEE: false,
  enableLogin: false,
  activeSecurity: false,
  languages: [],
  contextPath: "/",
  license: "NORMAL",
  baseUrl: "http://localhost",
  enableEmailInvites: true,
};

const BASE_LOGIN_CONFIG: AppConfig = {
  ...BASE_NO_LOGIN_CONFIG,
  enableLogin: true,
  activeSecurity: true,
};

const SIMULATION_SCENARIOS: SimulationScenario[] = [
  {
    label: "no-login-user-under-limit (no-license)",
    appConfig: {
      ...BASE_NO_LOGIN_CONFIG,
    },
  },
  {
    label: "no-login-admin-under-limit (no-license)",
    appConfig: {
      ...BASE_NO_LOGIN_CONFIG,
    },
  },
  {
    label: "no-login-user-over-limit (no-license)",
    appConfig: {
      ...BASE_NO_LOGIN_CONFIG,
    },
  },
  {
    label: "no-login-admin-over-limit (no-license)",
    appConfig: {
      ...BASE_NO_LOGIN_CONFIG,
    },
  },
  {
    label: "login-user-under-limit (no-license)",
    appConfig: {
      ...BASE_LOGIN_CONFIG,
      isAdmin: false,
    },
  },
  {
    label: "login-admin-under-limit (no-license)",
    appConfig: {
      ...BASE_LOGIN_CONFIG,
      isAdmin: true,
    },
  },
  {
    label: "login-user-over-limit (no-license)",
    appConfig: {
      ...BASE_LOGIN_CONFIG,
      isAdmin: false,
    },
  },
  {
    label: "login-admin-over-limit (no-license)",
    appConfig: {
      ...BASE_LOGIN_CONFIG,
      isAdmin: true,
    },
  },
];

function getActiveScenario(): SimulationScenario | null {
  if (!DEV_TESTING_MODE) {
    return null;
  }
  const scenario = SIMULATION_SCENARIOS[SIMULATION_INDEX];
  if (!scenario) {
    console.warn(
      "[Simulation] SIMULATION_INDEX out of range, using live backend.",
    );
    return null;
  }
  console.warn(
    `[Simulation] Using scenario #${SIMULATION_INDEX} (${scenario.label}).`,
  );
  return scenario;
}

export function getSimulatedAppConfig(): AppConfig | null {
  return getActiveScenario()?.appConfig ?? null;
}
