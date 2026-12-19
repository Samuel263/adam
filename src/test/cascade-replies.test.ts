import { describe, expect, it } from "vitest";

import { greet, slot } from "@/components/cascade/greetings";
import { pick, relatedFor } from "@/components/cascade/replies";

describe("Cascade predefined replies", () => {
  it("uses the greeting reply in the selected language", () => {
    expect(pick("Hello", "en")).toBe("Hi! How can I help you today?");
    expect(pick("Hola", "es")).toBe("¡Hola! ¿En qué puedo ayudarte hoy?");
  });

  it("keeps deterministic non-greeting replies stable", () => {
    expect(pick("Compare two options", "en")).toBe(
      pick("Compare two options", "en"),
    );
  });

  it("chooses a different reply when regenerating", () => {
    const original = pick("Explain this", "en");
    expect(pick("Explain this", "en", original)).not.toBe(original);
  });

  it("returns related prompts in the selected language", () => {
    const reply = pick("Hello", "en");
    expect(relatedFor(reply, "fr")[0]).toBe(
      "Comment pouvez-vous m’aider aujourd’hui",
    );
  });
});

describe("Cascade greetings", () => {
  it("preserves the original time slots", () => {
    expect(slot(5)).toBe("morning");
    expect(slot(12)).toBe("afternoon");
    expect(slot(19)).toBe("evening");
    expect(slot(23)).toBe("night");
  });

  it("personalizes a greeting with the first name", () => {
    const date = new Date("2026-01-01T08:00:00");
    expect(greet("en", "Ada Lovelace", 0, date)).toBe("Good morning, Ada");
  });

  it("removes the name placeholder cleanly when no name is available", () => {
    const date = new Date("2026-01-01T08:00:00");
    expect(greet("en", "", 0, date)).toBe("Good morning");
  });
});
