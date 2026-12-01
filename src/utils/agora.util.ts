import { RtcTokenBuilder, RtcRole } from 'agora-access-token';

export const generateAgoraToken = (
  channelName: string,
  uid: number,
): { token: string; expiresAt: Date } => {
  const appId = process.env.AGORA_APP_ID!;
  const appCertificate = process.env.AGORA_APP_CERTIFICATE!;
  const ttl = parseInt(process.env.AGORA_TOKEN_TTL_SECONDS || '3600', 10);

  const now = Math.floor(Date.now() / 1000);
  const privilegeExpiredTs = now + ttl;

  const token = RtcTokenBuilder.buildTokenWithUid(
    appId,
    appCertificate,
    channelName,
    uid,
    RtcRole.PUBLISHER,
    privilegeExpiredTs,
  );

  return {
    token,
    expiresAt: new Date(privilegeExpiredTs * 1000),
  };
};

export const generateChannelName = (appointmentId: string): string =>
  `consult-${appointmentId}-${Date.now()}`;