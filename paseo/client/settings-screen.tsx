import { type PluginSurfaceProps, useSettings } from "@getpaseo/plugin/client";
import { SettingsAction, SettingsCard, SettingsInput, SettingsSection, SettingsSelect } from "@getpaseo/plugin/client/ui";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import { type PinboardSettings, type SplitSide, layoutSettings, pinboardSettings } from "../shared/contracts";

const SIDES = [
  { label: "Right", value: "right" },
  { label: "Left", value: "left" },
  { label: "Above", value: "top" },
  { label: "Below", value: "bottom" },
] as const satisfies readonly { label: string; value: SplitSide }[];

export function SettingsScreen({ theme }: PluginSurfaceProps) {
  const settings = useSettings(pinboardSettings);
  const layout = useSettings(layoutSettings);
  const [draft, setDraft] = useState<Partial<PinboardSettings>>({});

  const values = settings.status === "ready" ? settings.values : null;
  const save = useCallback(async () => {
    if (settings.status !== "ready") return;
    if (await settings.save({ ...settings.values, ...draft }, settings.revision)) setDraft({});
  }, [settings, draft]);

  if (settings.status !== "ready" || !values) {
    const message = settings.status === "loading" ? "Loading…" : settings.status === "ready" ? "" : settings.error;
    return <Text style={{ color: theme.colors.foregroundMuted }}>{message}</Text>;
  }

  const input = (key: keyof PinboardSettings, label: string, hint: string, placeholder?: string) => (
    <SettingsInput
      label={label}
      hint={hint}
      initialValue={values[key]}
      placeholder={placeholder}
      onChangeText={(value) => setDraft((d) => ({ ...d, [key]: value }))}
    />
  );

  return (
    <View style={{ gap: 24 }}>
      <SettingsSection title="Boards">
        <SettingsCard>
          {input(
            "state",
            "State directory",
            "Where the plugin keeps the boards. Empty: paseo in the state directory of pinboard, ~/.local/state/pinboard/paseo on Linux.",
          )}
        </SettingsCard>
      </SettingsSection>
      <SettingsSection title="Board label">
        <SettingsCard>
          {input(
            "paseoCli",
            "Paseo CLI",
            "The paseo command the plugin runs to set the pinboard.board label on the owner of each board. Empty: the CLI of the Paseo app the daemon runs from, else paseo on the PATH of the daemon.",
          )}
        </SettingsCard>
      </SettingsSection>
      <SettingsCard>
        <SettingsAction
          label="Save changes"
          hint="Saves the settings of both sections."
          error={settings.saveError}
          actionLabel={settings.saving ? "Saving…" : "Save"}
          disabled={settings.saving || Object.keys(draft).length === 0}
          onPress={() => void save()}
        />
      </SettingsCard>
      <SettingsSection title="Layout on this device">
        <SettingsCard>
          {layout.status === "ready" ? (
            <SettingsSelect
              label="Split side"
              hint="Where the board opens beside the chat of an agent. Saved at once."
              error={layout.saveError}
              value={layout.values.split}
              options={SIDES}
              disabled={layout.saving}
              onValueChange={(split) => void layout.save({ ...layout.values, split }, layout.revision)}
            />
          ) : (
            <Text style={{ color: theme.colors.foregroundMuted }}>
              {layout.status === "loading" ? "Loading…" : layout.error}
            </Text>
          )}
        </SettingsCard>
      </SettingsSection>
    </View>
  );
}
