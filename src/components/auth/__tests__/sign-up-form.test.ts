import { describe, expect, it, vi } from "vitest";
import { signUpSchema } from "@/components/auth/sign-up-form";

vi.mock("@/lib/auth/auth-actions", () => ({ signUpAction: vi.fn() }));

function withName(name: string) {
  return signUpSchema.safeParse({
    name,
    email: "cook@example.com",
    password: "Password1",
    confirmPassword: "Password1",
    preferredTemperatureUnit: "celsius",
    preferredWeightUnit: "metric",
    preferredVolumeUnit: "metric",
  });
}

describe("sign-up name", () => {
  it.each(["Zoë", "O'Brien", "Anne-Marie", "美咲", "J", "a".repeat(100)])(
    "accepts %s",
    (name) => {
      expect(withName(name).success).toBe(true);
    },
  );

  it.each(["", "   ", "a".repeat(101)])("rejects %j", (name) => {
    expect(withName(name).success).toBe(false);
  });
});
