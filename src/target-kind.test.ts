import { describe, expect, it } from "vitest";
import { inferXmppTargetChatType } from "./normalize";
import { resolveXmppTargets } from "./directory";
import { xmppPlugin } from "./channel";

/**
 * Person vs room classification of outbound targets (2026-10-01).
 *
 * OpenClaw 9.x files the delivery-mirror copy of a sent message under a session
 * keyed by the target's kind. With no inferTargetChatType hook, a bare JID fell
 * through to "group", so Bot's morning briefing to alice@example.org was
 * filed under agent:main:xmpp:group:alice@..., a session Alice's DMs never read.
 */
describe("inferXmppTargetChatType", () => {
  it.each([
    ["alice@example.org", "direct"],
    ["xmpp:alice@example.org", "direct"],
    ["alice@example.org/phone", "direct"],
    ["user:alice@example.org", "direct"],
    ["team@conference.example.org", "group"],
    ["room:team@conference.example.org", "group"],
    ["channel:alice@example.org", "group"], // an explicit prefix wins
  ])("%s -> %s", (to, kind) => {
    expect(inferXmppTargetChatType({ to })).toBe(kind);
  });

  it.each(["", "   ", "alice", "last", "#general"])("leaves non-JID %j to OpenClaw", (to) => {
    expect(inferXmppTargetChatType({ to })).toBeUndefined();
  });

  it("is wired into the plugin's messaging adapter", () => {
    // OpenClaw calls messaging.inferTargetChatType({ to }) in detectTargetKind
    // and in the outbound session-route fallback; a missing hook means "group".
    expect(xmppPlugin.messaging.inferTargetChatType).toBe(inferXmppTargetChatType);
    expect(xmppPlugin.messaging.inferTargetChatType({ to: "alice@example.org" })).toBe("direct");
  });
});

describe("resolveXmppTargets only resolves a JID as the kind asked for", () => {
  const cfg = {
    channels: { xmpp: { jid: "bot@example.org", groups: ["team@conference.example.org"] } },
  } as any;
  const run = (kind: "user" | "group", inputs: string[]) =>
    resolveXmppTargets({ cfg, accountId: null, inputs, kind, runtime: {} as any });

  it("resolves a person's JID as a user, not as a group", async () => {
    const [asUser] = await run("user", ["alice@example.org"]);
    const [asGroup] = await run("group", ["alice@example.org"]);
    expect(asUser).toMatchObject({ resolved: true, id: "alice@example.org" });
    expect(asGroup).toMatchObject({ resolved: false });
  });

  it("resolves a room's JID as a group, not as a user", async () => {
    const [asGroup] = await run("group", ["team@conference.example.org"]);
    const [asUser] = await run("user", ["team@conference.example.org"]);
    expect(asGroup).toMatchObject({ resolved: true, id: "team@conference.example.org" });
    expect(asUser).toMatchObject({ resolved: false });
  });
});
