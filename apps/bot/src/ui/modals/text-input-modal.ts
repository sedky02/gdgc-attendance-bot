import {
  LabelBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  type ChatInputCommandInteraction,
  type MessageComponentInteraction,
  type ModalSubmitInteraction,
} from "discord.js";

/** The interaction kinds discord.js actually allows to call `showModal()` on. */
type ModalTriggerInteraction = ChatInputCommandInteraction | MessageComponentInteraction;

interface ModalFieldOptions {
  fieldId: string;
  label: string;
  style?: TextInputStyle;
  maxLength?: number;
  required?: boolean;
  placeholder?: string;
  /** Pre-fills the field — used by /edit-meeting-type to show the current name. */
  value?: string;
}

interface ModalOptions {
  customId: string;
  title: string;
  fields: ModalFieldOptions[];
}

type SingleFieldModalOptions = Omit<ModalOptions, "fields"> & ModalFieldOptions;

/** Builds a modal with labeled text fields, via the Components v2
 * `LabelBuilder` API (not the deprecated `TextInputBuilder.setLabel` /
 * `ModalBuilder.addComponents`). */
export function buildModal(opts: ModalOptions): ModalBuilder {
  const modal = new ModalBuilder().setCustomId(opts.customId).setTitle(opts.title);

  for (const field of opts.fields) {
    const textInput = new TextInputBuilder()
      .setCustomId(field.fieldId)
      .setStyle(field.style ?? TextInputStyle.Short)
      .setRequired(field.required ?? true);

    if (field.maxLength !== undefined) {
      textInput.setMaxLength(field.maxLength);
    }
    if (field.placeholder !== undefined) {
      textInput.setPlaceholder(field.placeholder);
    }
    if (field.value !== undefined) {
      textInput.setValue(field.value);
    }

    modal.addLabelComponents(new LabelBuilder().setLabel(field.label).setTextInputComponent(textInput));
  }

  return modal;
}

export function buildSingleFieldModal({ customId, title, ...field }: SingleFieldModalOptions): ModalBuilder {
  return buildModal({ customId, title, fields: [field] });
}

/**
 * Shows the modal and awaits its submission, scoped to the user who
 * triggered `interaction`. Rejects on timeout — same as
 * `awaitModalSubmit`/`awaitMessageComponent` — so callers keep their
 * existing try/catch around this call.
 */
export async function awaitModal(
  interaction: ModalTriggerInteraction,
  modal: ModalBuilder,
  timeoutMs: number,
): Promise<ModalSubmitInteraction> {
  await interaction.showModal(modal);

  return interaction.awaitModalSubmit({
    filter: (i) => i.customId === modal.data.custom_id && i.user.id === interaction.user.id,
    time: timeoutMs,
  });
}
