import { useState } from "react";
import useTranslation from "next-translate/useTranslation";
import { ChipField, ChipSet, InputChip } from "@suankularb-components/react";
import { StylableFC } from "@/utils/types/common";

/**
 * A Chip Field for allergies.
 *
 * @param label Override the Chip Field label.
 * @param allergies An array of allergies, each represented by a string in Thai.
 * @param onChange Triggers when a Chip is added/removed.
 *
 * @returns A Chip Field.
 */
const AllergiesField: StylableFC<{
  label?: string;
  allergies: string[];
  onChange: (value: string[]) => void;
}> = ({ label, allergies, onChange, style, className }) => {
  const { t } = useTranslation("account/about");

  const [allergyField, setAllergyField] = useState("");

  function addEntry(value: string) {
    const entry = value.trim();
    if (!entry || allergies.includes(entry)) return;
    onChange([...allergies, entry]);
  }

  function commitEntry() {
    addEntry(allergyField);
    setAllergyField("");
  }

  return (
    <div
      style={{ display: "contents" }}
      onBlur={(event) => {
        const nextTarget = event.relatedTarget as Node | null;
        if (nextTarget && event.currentTarget.contains(nextTarget)) return;
        commitEntry();
      }}
    >
      <ChipField
        label={label || t("general.allergies")}
        helperMsg={t("general.allergies_helper")}
        value={allergyField}
        onChange={setAllergyField}
        onNewEntry={addEntry}
        onDeleteLast={() => onChange(allergies.slice(0, -1))}
        entrySeparators={[",", ";"]}
        style={style}
        className={className}
      >
        <ChipSet>
          {allergies.map((allergy: string) => (
            <InputChip
              key={allergy}
              onDelete={() =>
                onChange(
                  allergies.filter(
                    (mapAllergy: string) => allergy !== mapAllergy,
                  ),
                )
              }
            >
              {allergy}
            </InputChip>
          ))}
        </ChipSet>
      </ChipField>
    </div>
  );
};

export default AllergiesField;
