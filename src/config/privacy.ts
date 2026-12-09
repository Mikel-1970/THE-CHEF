export type PrivacyConfig = {
  status: 'draft' | 'approved';
  controllerName: string | null;
  /** Include when applicable to the operator; neither field is a universal GDPR gate. */
  taxId: string | null;
  address: string | null;
  rightsEmail: string | null;
  legalBases: string | null;
  retention: string | null;
  internationalTransfers: string | null;
  approvedAt: string | null;
};

/** Use only information confirmed for this app. A brand, another business owned by
 * the administrator or a support address does not establish the controller.
 * Legal texts must describe the actual purposes, providers and retention process. */
export const privacyConfig: PrivacyConfig = {
  status: 'draft', controllerName: 'Miguel Eguiluz Salas', taxId: null, address: null,
  rightsEmail: 'meguiluzsalas@gmail.com', legalBases: null, retention: null,
  internationalTransfers: null, approvedAt: null,
};

const hasText = (value: string | null): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const isRecordedDate = (value: string | null) =>
  hasText(value) && /^\d{4}-\d{2}-\d{2}(?:T.+)?$/.test(value) && Number.isFinite(Date.parse(value));

export const isPrivacyNoticeApproved = (config: PrivacyConfig = privacyConfig) =>
  config.status === 'approved'
  && [config.controllerName, config.legalBases, config.retention, config.internationalTransfers].every(hasText)
  && typeof config.rightsEmail === 'string'
  && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.rightsEmail.trim())
  && isRecordedDate(config.approvedAt);

/** Product decision already agreed for ¡A la mesa!; not a universal GDPR age. */
export const MINIMUM_REGISTRATION_AGE = 16;

export type RegistrationConfig = {
  state: 'closed' | 'open';
  conditionsStatus: 'draft' | 'approved';
  conditionsVersion: string | null;
  serverPolicyVerifiedAt: string | null;
};

/** Publishing a complete notice must never reopen registration on its own.
 * This client gate does not replace the Supabase Auth restriction. The recorded
 * server check must cover direct registration requests and the intended mode. */
export const registrationConfig: RegistrationConfig = {
  state: 'closed',
  conditionsStatus: 'draft',
  conditionsVersion: null,
  serverPolicyVerifiedAt: null,
};

export const isRegistrationOpen = (
  privacy: PrivacyConfig = privacyConfig,
  registration: RegistrationConfig = registrationConfig,
) => isPrivacyNoticeApproved(privacy)
  && registration.state === 'open'
  && registration.conditionsStatus === 'approved'
  && hasText(registration.conditionsVersion)
  && isRecordedDate(registration.serverPolicyVerifiedAt);
