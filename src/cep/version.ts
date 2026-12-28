export type SaerReleaseChannel = 'stable' | 'beta' | 'dev';

export const SAER_VERSION = '2.3.0';
export const SAER_HOST_VER = 19;
export const SAER_CHANNEL: SaerReleaseChannel = 'stable';

export const SAER_DISPLAY_VERSION =
  SAER_CHANNEL === 'stable' ? `v${SAER_VERSION}` : `v${SAER_VERSION}-${SAER_CHANNEL}`;

export const SAER_ZIP_NAME = `com.saer.panel_v${SAER_VERSION}${
  SAER_CHANNEL === 'stable' ? '' : `-${SAER_CHANNEL}`
}.zip`;
