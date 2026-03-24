export interface SignUpData {
  name: string;
  bizName: string;
  email: string;
  websiteUrl: string;
  mobileNo: string;
  password: string;
  businessSize: string;
}

export interface SignUpResponse {
  message: string;
  email: string;
  mobileNo: string;
  wydelyBusinessId: string;
  emailOtp?: string;
  whatsappOtp?: string;
}

export interface VerifyOtpData {
  email: string;
  emailOtp: string;
  // whatsappOtp: string;
}

export interface VerifyOtpResponse {
  accessTokenExpiresAt: string;
  sessionId: string;
  message: string;
  wydelyBusinessId: string;
  accessToken: string;
  email: string;
  refreshToken: string;
}

export interface LoginUser {
  id: number;
  wydelyBusinessId: string;
  businessName: string;
  businessEmail: string;
  businessWebsiteUrl: string;
  businessWhatsappNumber: string;
  isVerifiedUser: boolean;
  isActive: boolean;
  createdAt: string;
  appVersion: string;
}

export interface LoginResponse {
  accessTokenExpiresAt: string;
  sessionId: string;
  message: string;
  wydelyBusinessId: string;
  accessToken: string;
  email: string;
  refreshToken: string;
  loginMethod?: 'otp' | 'password';
}

export interface SendOtpResponse {
  message: string;
  email: string;
  mobileNo: string;
  otp?: string;
}

export interface ErrorResponse {
  displayError?: string;
  errorMessage?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: ErrorResponse | string; // Can be ErrorResponse object or string for backward compatibility
}

export interface TemplateOption {
  id: string;
  title: string;
  message: string;
  content: {
    text: boolean;
    image: boolean;
    button: boolean;
  };
  buttonText?: string;
  buttonCta?: string;
  tags: string[];
}

// --- Get All Templates API response (WhatsApp Business API style) ---
export interface WhatsAppTemplateComponent {
  type: string;
  text?: string;
  format?: string;
  example?: unknown;
}

export interface QualityScore {
  score: string;
  date: number;
}

export interface WhatsAppTemplate {
  id: string;
  category: string;
  components: WhatsAppTemplateComponent[];
  language: string;
  name: string;
  quality_score: QualityScore;
  rejected_reason: string;
  status: string;
}

export interface GetAllTemplatesPaging {
  before: string;
  after: string;
}

export interface GetAllTemplatesData {
  total: number;
  data: WhatsAppTemplate[];
  paging: GetAllTemplatesPaging;
}

/** Get body text from WhatsApp template components (BODY type). */
export function getTemplateBodyText(template: WhatsAppTemplate): string {
  const body = template.components?.find((c) => c.type === 'BODY');
  return body?.text ?? '';
}

/** Check if template has a media header (IMAGE, VIDEO, etc.). */
export function templateHasMediaHeader(template: WhatsAppTemplate): boolean {
  const header = template.components?.find((c) => c.type === 'HEADER');
  return header?.format === 'IMAGE' || header?.format === 'VIDEO' || header?.format === 'DOCUMENT';
}

/** Check if template has buttons. */
export function templateHasButtons(template: WhatsAppTemplate): boolean {
  return template.components?.some((c) => c.type === 'BUTTONS') ?? false;
}

// --- Submit Template API (POST /api/v1/submit-template) - aligns with Templates_JSON.json ---
export type SubmitTemplateComponent =
  | SubmitTemplateHeaderComponent
  | SubmitTemplateBodyComponent
  | SubmitTemplateFooterComponent
  | SubmitTemplateButtonsComponent
  | SubmitTemplateLimitedTimeOfferComponent
  | SubmitTemplateCarouselComponent;

export interface SubmitTemplateHeaderComponent {
  type: 'HEADER';
  format: 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT';
  text?: string;
  example?: { header_handle?: string[] };
}

export interface SubmitTemplateBodyComponent {
  type: 'BODY';
  text: string;
  example?: { body_text?: string[] };
}

export interface SubmitTemplateFooterComponent {
  type: 'FOOTER';
  text: string;
}

export type SubmitTemplateButton =
  | { type: 'PHONE_NUMBER'; text: string; phone_number: string }
  | { type: 'URL'; text: string; url: string; example?: string[] }
  | { type: 'QUICK_REPLY'; text: string }
  | { type: 'COPY_CODE'; example: string }
  | { type: 'OTP'; otp_type: string; text: string };

export interface SubmitTemplateButtonsComponent {
  type: 'BUTTONS';
  buttons: SubmitTemplateButton[];
}

export interface SubmitTemplateLimitedTimeOfferComponent {
  type: 'LIMITED_TIME_OFFER';
  limited_time_offer: { text: string; has_expiration?: boolean };
}

export interface SubmitTemplateCarouselCardComponent {
  type: 'HEADER' | 'BODY' | 'BUTTONS';
  format?: 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT';
  text?: string;
  example?: { header_handle?: string[]; body_text?: string[] };
  buttons?: SubmitTemplateButton[];
}

export interface SubmitTemplateCarouselCard {
  components: SubmitTemplateCarouselCardComponent[];
}

export interface SubmitTemplateCarouselComponent {
  type: 'CAROUSEL';
  cards: SubmitTemplateCarouselCard[];
}

export interface SubmitTemplatePayload {
  wydelyBusinessId: string;
  name: string;
  category: string;
  language: string;
  components: SubmitTemplateComponent[];
}

// --- WhatsApp-style template payload (aligns with Templates_JSON.json) ---
export type TemplateCategoryPayload = 'MARKETING' | 'TRANSACTIONAL' | 'AUTHENTICATION' | 'UTILITY';

export type HeaderFormat = 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT';

export interface TemplateComponentExample {
  header_handle?: string[];
  body_text?: string[][] | string[];
}

export interface TemplateButtonBase {
  type: 'PHONE_NUMBER' | 'URL' | 'QUICK_REPLY' | 'COPY_CODE' | 'OTP';
  text?: string;
}
export interface TemplateButtonPhone extends TemplateButtonBase {
  type: 'PHONE_NUMBER';
  text: string;
  phone_number: string;
}
export interface TemplateButtonUrl extends TemplateButtonBase {
  type: 'URL';
  text: string;
  url: string;
  example?: string[];
}
export interface TemplateButtonQuickReply extends TemplateButtonBase {
  type: 'QUICK_REPLY';
  text: string;
}
export interface TemplateButtonCopyCode extends TemplateButtonBase {
  type: 'COPY_CODE';
  example: string;
}
export interface TemplateButtonOtp extends TemplateButtonBase {
  type: 'OTP';
  otp_type: string;
  text: string;
}
export type TemplateButton =
  | TemplateButtonPhone
  | TemplateButtonUrl
  | TemplateButtonQuickReply
  | TemplateButtonCopyCode
  | TemplateButtonOtp;

export interface TemplateHeaderComponent {
  type: 'HEADER';
  format: HeaderFormat;
  text?: string;
  example?: TemplateComponentExample;
}
export interface TemplateBodyComponent {
  type: 'BODY';
  text: string;
  example?: TemplateComponentExample;
}
export interface TemplateButtonsComponent {
  type: 'BUTTONS';
  buttons: TemplateButton[];
}
export interface TemplateFooterComponent {
  type: 'FOOTER';
  text: string;
}
export interface TemplateLimitedTimeOfferComponent {
  type: 'LIMITED_TIME_OFFER';
  limited_time_offer: { text: string; has_expiration?: boolean };
}
export interface TemplateCarouselCardComponent {
  components: (
    | TemplateHeaderComponent
    | TemplateBodyComponent
    | TemplateButtonsComponent
    | TemplateFooterComponent
  )[];
}
export interface TemplateCarouselComponent {
  type: 'CAROUSEL';
  cards: TemplateCarouselCardComponent[];
}

export type TemplateComponent =
  | TemplateHeaderComponent
  | TemplateBodyComponent
  | TemplateButtonsComponent
  | TemplateFooterComponent
  | TemplateLimitedTimeOfferComponent
  | TemplateCarouselComponent;

/** Payload for template creation UI – matches structure in Templates_JSON.json (WhatsApp Business API style). */
export interface CreateTemplatePayload {
  name: string;
  category: TemplateCategoryPayload;
  language: string;
  components: TemplateComponent[];
}

// --- Unified template creation payload (one shape for all template types; backend can consume as-is) ---

/** Template type selected in UI dropdown. Determines which fields are used. */
export type TemplateTypeUI =
  | 'TEXT'
  | 'IMAGE'
  | 'VIDEO'
  | 'DOCUMENT'
  | 'LOCATION'
  | 'CAROUSEL'
  | 'LIMITED_TIME_OFFER';

/** Header for template. TEXT = text header; IMAGE/VIDEO/DOCUMENT = media URL. Null when type has no header. */
export interface UnifiedTemplateHeader {
  format: 'TEXT' | 'IMAGE' | 'VIDEO' | 'DOCUMENT';
  /** For format TEXT */
  text?: string | null;
  /** For format IMAGE, VIDEO, DOCUMENT. Single URL or first URL sent to backend. */
  mediaUrl?: string | null;
  /** Optional; backend can use for WhatsApp header_handle array. */
  header_handle?: string[] | null;
}

/** Body with optional variable examples ({{1}}, {{2}}). */
export interface UnifiedTemplateBody {
  text: string;
  /** Example values for variables, e.g. [["Val1", "Val2"]] */
  example?: string[][] | null;
}

/** One card in a carousel. Same media type (IMAGE or VIDEO) for all cards. */
export interface UnifiedCarouselCard {
  mediaType: 'IMAGE' | 'VIDEO';
  mediaUrl: string;
  body: UnifiedTemplateBody;
  buttons?: TemplateButton[] | null;
}

/** Carousel-specific data. Format text acts as header above carousel. */
export interface UnifiedCarousel {
  /** Optional header/format text above the carousel. */
  formatText?: string | null;
  cards: UnifiedCarouselCard[];
}

/** Limited time offer block. */
export interface UnifiedLimitedTimeOffer {
  text: string;
  has_expiration?: boolean;
}

/** Location (for templateType LOCATION). Use when WhatsApp supports location component. */
export interface UnifiedTemplateLocation {
  /** Optional label or address text */
  text?: string | null;
  /** If backend needs lat/long */
  latitude?: number | null;
  longitude?: number | null;
}

/**
 * Common payload for all template types. Send this from UI to backend; unused fields can be null.
 * Backend builds WhatsApp components array from templateType and non-null fields.
 *
 * Which fields are used per templateType:
 * - TEXT       -> header (TEXT), body, footer, buttons
 * - IMAGE      -> header (IMAGE), body, footer, buttons
 * - VIDEO      -> header (VIDEO), body, footer, buttons
 * - DOCUMENT   -> header (DOCUMENT), body, footer, buttons
 * - LOCATION   -> body, footer, buttons, location
 * - CAROUSEL   -> carousel (formatText, cards: media + body + buttons per card)
 * - LIMITED_TIME_OFFER -> header (IMAGE|VIDEO), body, limited_time_offer, buttons
 */
export interface UnifiedCreateTemplatePayload {
  /** Template name, snake_case */
  name: string;
  category: TemplateCategoryPayload;
  language: string;
  /** UI-selected type; determines which of the optional fields are used */
  templateType: TemplateTypeUI;

  /** TEXT: header with format TEXT. IMAGE/VIDEO/DOCUMENT: header with that format. LIMITED_TIME_OFFER: header IMAGE or VIDEO. Null for LOCATION, CAROUSEL */
  header: UnifiedTemplateHeader | null;

  /** Main body. Present for TEXT, IMAGE, VIDEO, DOCUMENT, LOCATION, LIMITED_TIME_OFFER. For CAROUSEL, body is per card. */
  body: UnifiedTemplateBody | null;

  /** Optional footer. Used for TEXT, IMAGE, VIDEO, DOCUMENT, LOCATION, LIMITED_TIME_OFFER */
  footer: string | null;

  /** Optional buttons. Used for TEXT, IMAGE, VIDEO, DOCUMENT, LOCATION, LIMITED_TIME_OFFER, and per card in CAROUSEL */
  buttons: TemplateButton[] | null;

  /** Only for templateType LOCATION */
  location: UnifiedTemplateLocation | null;

  /** Only for templateType CAROUSEL. Format = header; each card has media (Image/Video), body, buttons */
  carousel: UnifiedCarousel | null;

  /** Only for templateType LIMITED_TIME_OFFER */
  limited_time_offer: UnifiedLimitedTimeOffer | null;
}

export interface UserAccountProfile {
  displayName: string;
  email: string;
  whatsappNumber: string;
  userName: string;
}

export type Contact = {
  id: string;
  name: string;
  mobileNumber: string;
  tags: string;
  source: string;
  status: 'Inactive' | 'Active';
  state: string;
  lastActive: string;
  optedIn: 'Yes' | 'No' | '-';
  mauStatus: 'Active' | 'Inactive';
  conversationStatus: 'Active' | 'Inactive';
};

type CampaignType = 'broadcast' | 'api';

export type Campaign = {
  id: string;
  name: string;
  type: CampaignType;
  createdAt: string;
  status: 'Active' | 'Inactive';
  audience: string;
};

export interface CreateCampaignData {
  campaignName: string;
  templateId: string;
  projectId?: string;
  // Add other filter criteria if needed
}

export interface CreateCampaignResponse {
  campaignName: string;
  templateName: string;
  templateContent: TemplateOption;
  audienceSize: number;
  campaignCost: number;
  walletBalance: number;
}

export type ProjectStatus = 'verified' | 'pending';

export type Project = {
  // Core fields (mapped from API)
  id: string; // from projectId
  name: string;
  wabaPhoneNumber: string; // from waNumber
  status: ProjectStatus; // derived from isWhatsappVerified
  activePlan: string;
  createdAt: string;

  // Additional API response fields
  projectId?: string;
  type?: string;
  businessId?: string;
  planActivatedOn?: number;
  sandbox?: boolean;
  createdAtTimestamp?: number;
  updatedAtTimestamp?: number;
  planRenewalOn?: number | null;
  scheduledSubscriptionChanges?: unknown | null;
  waNumber?: string;
  waMessagingTier?: string;
  billingCurrency?: string;
  timezone?: string;
  subscriptionStartedOn?: number | null;
  isWhatsappVerified?: boolean;
  dailyTemplateLimit?: number;
  wabaAppStatus?: string | null;
  error?: string | null;
  userEmail?: string;
  wabaId?: string;
};

export interface CreateProjectData {
  name: string;
}

export interface CreateProjectResponse {
  message: string;
  project: Project;
}

// Raw API response type (what the API actually returns)
export interface RawProjectApiResponse {
  id: number;
  type: string;
  projectId: string;
  name: string;
  businessId: string;
  planActivatedOn: number;
  status: string;
  sandbox: boolean;
  activePlan: string;
  createdAtTimestamp: number;
  updatedAtTimestamp: number;
  planRenewalOn: number | null;
  scheduledSubscriptionChanges: unknown | null;
  waNumber: string;
  waMessagingTier: string;
  billingCurrency: string;
  timezone: string;
  subscriptionStartedOn: number | null;
  isWhatsappVerified: boolean;
  dailyTemplateLimit: number;
  wabaAppStatus: string | null;
  error: string | null;
  userEmail: string;
  createdAt: string;
}

/** Response payload from GET /api/v1/project/list (data array in ApiResponse) */
export type GetProjectsApiResponse = RawProjectApiResponse[];

export interface GetProjectsResponse {
  projects: Project[];
}

// Dashboard Types
export interface DashboardData {
  companyName: string;
  balance: number;
  whatsappStatus: 'LIVE' | 'PENDING' | 'INACTIVE';
  qualityRating: 'LOW' | 'MEDIUM' | 'HIGH';
  remainingQuota: number;
  userProfile: {
    name: string;
    role: string;
    phoneNumber: string;
    avatarInitial: string;
  };
  balances: {
    marketing: number;
    utility: number;
    authentication: number;
  };
  kycStatus: {
    status: 'PENDING' | 'COMPLETED' | 'IN_PROGRESS';
    stepNumber: number;
  };
  creditsBanner: {
    creditsAmount: number;
    steps: {
      id: string;
      label: string;
      completed: boolean;
    }[];
  };
  referralData: {
    referralLink: string;
    earningsAmount: number;
    pointsPerSignup: number;
  };
}
