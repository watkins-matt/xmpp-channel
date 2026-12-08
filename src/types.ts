import type { OpenClawConfig, RuntimeEnv, WizardPrompter } from "openclaw/plugin-sdk";
import type { SecretInput } from "./secret.js";

/**
 * Direct chat policy type
 */
export type DmPolicy = "disabled" | "open" | "pairing" | "allowlist";

/**
 * Group Policy type
 */
export type GroupPolicy = "open" | "allowlist";

/**
 * XMPP actions configuration
 */
export interface XmppActionConfig {
  /** Enable XEP-0444 reactions */
  reactions?: boolean;
  /** Enable send message action */
  sendMessage?: boolean;
}

/**
 * Tool policy for group tool access control
 */
export interface XmppToolPolicy {
  /** Tools to explicitly allow */
  allow?: string[];
  /** Tools to add to an existing allow list */
  alsoAllow?: string[];
  /** Tools to explicitly deny */
  deny?: string[];
}

/**
 * Per-group configuration
 */
export interface XmppGroupConfig {
  /** Require @mention in this group */
  requireMention?: boolean;
  /** Group-level tool access policy */
  tools?: XmppToolPolicy;
  /** Per-sender tool access overrides */
  toolsBySender?: Record<string, XmppToolPolicy>;
}

/**
 * OMEMO encryption configuration
 */
export interface XmppOmemoConfig {
  /** Enable OMEMO encryption support */
  enabled?: boolean;
  /** Device label for this bot instance */
  deviceLabel?: string;
  /** Bare JIDs that get no post-connect session-resync message (typically other bots) */
  bootstrapExclude?: string[];
}

/**
 * XMPP channel configuration
 */
export interface XmppConfig {
  /** Bot JID (e.g., bot@example.com) */
  jid: string;
  /** XMPP account password: a string, or a SecretRef until the gateway resolves it (src/secret.ts) */
  password: SecretInput;
  /** XMPP server hostname (defaults to JID domain) */
  server?: string;
  /** XMPP server port (default: 5222) */
  port?: number;
  /** XMPP resource identifier (auto-generated for uniqueness) */
  resource?: string;
  /** Nickname shown in group chats */
  nickname?: string;
  /** Account display name */
  name?: string;
  /** Whether this account is enabled */
  enabled?: boolean;
  /** Allow agent to modify config (default: true) */
  configWrites?: boolean;
  /** Direct message policy */
  dmPolicy?: DmPolicy;
  /** Group message policy */
  groupPolicy?: GroupPolicy;
  /** Bot owner / trusted JIDs — always have direct chat access */
  allowFrom?: string[];
  /** DM allowlist — additional JIDs allowed to direct-chat when dmPolicy is 'allowlist' (owners always have access regardless) */
  dmAllowlist?: string[];
  /** Allowed sender JIDs for groups (if different from allowFrom) */
  groupAllowFrom?: string[];
  /** Group chat rooms to join */
  groups?: string[];
  /** Action configuration (reactions, etc.) */
  actions?: XmppActionConfig;
  /** Inbound message prefix */
  messagePrefix?: string;
  /** Heartbeat visibility */
  heartbeatVisibility?: "visible" | "hidden";
  /** Per-group settings (keyed by room JID or "*" for default) */
  groupSettings?: Record<string, XmppGroupConfig>;
  /** Send read receipts for incoming messages (XEP-0333, default true) */
  sendReadReceipts?: boolean;
  /** OMEMO encryption configuration */
  omemo?: XmppOmemoConfig;
  /** Multi-account configuration */
  accounts?: Record<string, XmppConfig>;
}

/**
 * Resolved account with runtime state
 */
export interface ResolvedXmppAccount {
  accountId: string;
  config: XmppConfig;
  enabled: boolean;
}

/**
 * Account descriptor for UI display
 */
export interface XmppAccountDescriptor {
  accountId: string;
  name?: string;
  enabled: boolean;
  configured: boolean;
  dmPolicy?: DmPolicy;
  allowFrom?: string[];
}

/**
 * Inbound XMPP message
 */
export interface XmppInboundMessage {
  id: string;
  from: string;
  to: string;
  body: string;
  type: "chat" | "groupchat" | "headline" | "normal" | "error";
  timestamp: number;
  isGroup: boolean;
  roomJid?: string;
  senderNick?: string;
  /** XEP-0461: ID of message being replied to */
  replyToId?: string;
  /** XEP-0461: Body of message being replied to (from fallback) */
  replyToBody?: string;
  /** XEP-0359: Server-assigned stanza ID (preferred for reactions/references) */
  stanzaId?: string;
  /** Raw stanza 'id' attribute (some clients like Gajim use this directly) */
  rawStanzaId?: string;
  /** XEP-0359 <origin-id> — the SENDER's stable self-assigned id. Per XEP-0444
   *  this is what a 1:1 reaction must target (Conversations indexes its own sent
   *  messages by origin-id, NOT by the recipient-server stanza-id). */
  originId?: string;
  /** True if the incoming message was OMEMO encrypted */
  wasEncrypted?: boolean;
  /** Sender JID for OMEMO encryption (bare JID, needed for MUC) */
  senderJidForOmemo?: string;
  /** XEP-0066 Out-of-Band Data: attachment URL the peer included (file upload, image) */
  oobUrl?: string;
  /** XEP-0066 Out-of-Band Data: optional human-readable description of the attachment */
  oobDesc?: string;
}

/**
 * Channel account snapshot for status updates
 */
export interface ChannelAccountStatusPatch {
  accountId: string;
  running?: boolean;
  connected?: boolean;
  lastStartAt?: number | null;
  lastStopAt?: number | null;
  lastConnectedAt?: number | null;
  lastDisconnect?: number | null;
  lastError?: string | null;
  lastInboundAt?: number | null;
  [key: string]: unknown;
}

/**
 * Gateway start context from OpenClaw
 */
export interface GatewayStartContext {
  account: ResolvedXmppAccount;
  accountId: string;
  cfg: OpenClawConfig;
  abortSignal?: AbortSignal;
  log?: Logger;
  runtime?: unknown;
  setStatus?: (patch: ChannelAccountStatusPatch) => void;
  getStatus?: () => ChannelAccountStatusPatch;
}

/**
 * Gateway stop result
 */
export interface GatewayStopResult {
  stop: () => void;
}

/**
 * Logger interface matching OpenClaw
 */
export interface Logger {
  debug?: (message: string, ...args: unknown[]) => void;
  info?: (message: string, ...args: unknown[]) => void;
  warn?: (message: string, ...args: unknown[]) => void;
  error?: (message: string, ...args: unknown[]) => void;
}

/**
 * Send result
 */
export interface SendResult {
  ok: boolean;
  error?: string;
  messageId?: string;
  data?: unknown;
}

/**
 * Channel message action names supported by this plugin. Names align with
 * the SDK's canonical CHANNEL_MESSAGE_ACTION_NAMES vocabulary so OpenClaw's
 * tool builder accepts them (`edit` and `unsend` are the SDK's standard
 * names for XEP-0308 LMC and XEP-0424 Retraction respectively, used by
 * iMessage and other plugins). We keep a narrow local union rather than
 * re-exporting the SDK type because the SDK's d.ts re-export uses a
 * suffixed internal name that doesn't surface through the package boundary.
 */
export type ChannelMessageActionName = "react" | "poll" | "send" | "edit" | "unsend";

/**
 * Channel directory entry
 */
export interface ChannelDirectoryEntry {
  kind: "user" | "group";
  id: string;
  name?: string;
  raw?: Record<string, unknown>;
}

/**
 * Channel resolve result (for target resolution)
 */
export interface ChannelResolveResult {
  input: string;
  resolved: boolean;
  id?: string;
  name?: string;
  note?: string;
}

/**
 * Channel account snapshot for status
 */
export interface ChannelAccountSnapshot {
  accountId?: string;
  name?: string;
  enabled?: boolean;
  configured?: boolean;
  connected?: boolean;
  running?: boolean;
  lastConnectedAt?: number | null;
  lastDisconnect?: number | null;
  lastMessageAt?: number | null;
  lastEventAt?: number | null;
  lastInboundAt?: number | null;
  lastOutboundAt?: number | null;
  lastError?: string | null;
  lastStartAt?: number | null;
  lastStopAt?: number | null;
  [key: string]: unknown;
}

/**
 * Channel status issue
 */
export interface ChannelStatusIssue {
  channel: string;
  accountId: string;
  kind: "auth" | "runtime" | "config";
  message: string;
  fix?: string;
}

/**
 * Channel onboarding status
 */
export interface ChannelOnboardingStatus {
  channel: string;
  configured: boolean;
  statusLines: string[];
  selectionHint?: string;
  quickstartScore?: number;
}

/**
 * Channel onboarding result
 */
export interface ChannelOnboardingResult {
  cfg: OpenClawConfig;
  accountId?: string;
}

/**
 * Channel onboarding context
 */
export interface ChannelOnboardingContext {
  cfg: OpenClawConfig;
  runtime: RuntimeEnv;
  prompter: WizardPrompter;
  options?: Record<string, unknown>;
  accountOverrides?: Record<string, string>;
  shouldPromptAccountIds?: boolean;
  forceAllowFrom?: boolean;
}

/**
 * Channel onboarding adapter
 */
export interface ChannelOnboardingAdapter {
  channel: string;
  getStatus: (ctx: { cfg: OpenClawConfig; accountOverrides?: Record<string, string> }) => Promise<ChannelOnboardingStatus>;
  configure: (ctx: ChannelOnboardingContext) => Promise<ChannelOnboardingResult>;
  dmPolicy?: {
    label: string;
    channel: string;
    policyKey: string;
    allowFromKey: string;
    getCurrent: (cfg: OpenClawConfig) => string;
    setPolicy: (cfg: OpenClawConfig, policy: string) => OpenClawConfig;
    promptAllowFrom?: (params: { cfg: OpenClawConfig; prompter: WizardPrompter }) => Promise<OpenClawConfig>;
  };
}

/**
 * Threading tool context
 */
export interface ThreadingToolContext {
  currentChannelId?: string;
  currentThreadId?: string;
  hasRepliedRef?: { value: boolean };
}
