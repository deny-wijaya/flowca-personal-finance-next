import { describe, expect, it } from "vitest";
import { replaceMessage, type ChatMessage } from "./chat-messages";

const user = (id: number, text: string): ChatMessage => ({ id, kind: "user-text", text, voice: false });
const typing = (id: number): ChatMessage => ({ id, kind: "typing", text: "Koko sedang membaca…" });
const reply = (id: number, text: string): ChatMessage => ({ id, kind: "ai-text", text });

describe("replaceMessage", () => {
  const twoWaiting = [user(1, "bensin 30rb"), typing(2), user(3, "kopi 22rb"), typing(4)];

  it("mengganti gelembung milik satu pesan saja, pesan lain tetap menunggu balasan", () => {
    expect(replaceMessage(twoWaiting, 2, reply(2, "balasan bensin"))).toEqual([user(1, "bensin 30rb"), reply(2, "balasan bensin"), user(3, "kopi 22rb"), typing(4)]);
  });

  it("menaruh balasan di bawah pesannya walau balasan datang tidak berurutan", () => {
    const afterSecond = replaceMessage(twoWaiting, 4, reply(4, "balasan kopi"));
    expect(replaceMessage(afterSecond, 2, reply(2, "balasan bensin")).map((message) => message.id)).toEqual([1, 2, 3, 4]);
  });

  it("bisa mengganti satu gelembung dengan beberapa pesan, misalnya foto lalu gelembung baru", () => {
    expect(replaceMessage(twoWaiting, 2, reply(5, "foto"), typing(2)).map((message) => message.id)).toEqual([1, 5, 2, 3, 4]);
  });
});
