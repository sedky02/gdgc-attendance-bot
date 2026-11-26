import { describe, expect, it } from "vitest";
import { TextInputStyle } from "discord.js";
import { buildModal, buildSingleFieldModal } from "./text-input-modal.js";

describe("buildModal", () => {
  it("builds one labeled text input per field, in order, with the requested limits", () => {
    const modal = buildModal({
      customId: "evt:test",
      title: "Check in",
      fields: [
        { fieldId: "name", label: "Name", maxLength: 100 },
        { fieldId: "email", label: "Email", maxLength: 254, placeholder: "you@example.com" },
      ],
    }).toJSON();

    expect(modal.custom_id).toBe("evt:test");
    expect(modal.title).toBe("Check in");
    expect(modal.components).toHaveLength(2);
    expect(modal.components.map((label) => (label as { label: string }).label)).toEqual(["Name", "Email"]);
    const inputs = modal.components.map((label) => (label as unknown as { component: Record<string, unknown> }).component);
    expect(inputs.map((input) => input.custom_id)).toEqual(["name", "email"]);
    expect(inputs[1]).toMatchObject({ max_length: 254, placeholder: "you@example.com", required: true, style: TextInputStyle.Short });
  });
});

describe("buildSingleFieldModal", () => {
  it("builds a modal with exactly one field", () => {
    const modal = buildSingleFieldModal({ customId: "x", title: "T", label: "Name", fieldId: "name", value: "Old" }).toJSON();

    expect(modal.components).toHaveLength(1);
    expect((modal.components[0] as unknown as { component: { value: string } }).component.value).toBe("Old");
  });
});
