// Imports
import getCurrentAcademicYear from "@/utils/helpers/getCurrentAcademicYear";
import logError from "@/utils/helpers/logError";
import { APICompactClassroom } from "@/utils/types/api/classroom";
import { BackendReturn } from "@/utils/types/backend";
import { Classroom } from "@/utils/types/classroom";
import { MySKClient } from "@/utils/types/fetch";

/**
 * Fetch all Classrooms in the current (or specified) academic year.
 *
 * @param mysk The MySK Client to use.
 * @param options Options.
 * @param options.year The academic year to fetch Classrooms from.
 *
 * @returns A Backend Return of an array of Classrooms.
 */
export default async function getLookupClassrooms(
  mysk: MySKClient,
  options?: Partial<{ year: number }>,
): Promise<BackendReturn<Pick<Classroom, "id" | "number" | "main_room">[]>> {
  const { data, error } = await mysk.fetch<APICompactClassroom[]>(
    "/v1/classrooms",
    {
      query: {
        fetch_level: "compact",
        filter: { data: { year: options?.year || getCurrentAcademicYear() } },
        sort: { by: ["number"], ascending: true },
        pagination: { p: 1, size: 200 },
      },
    },
  );

  if (error || !data) {
    logError("getLookupClassrooms", error);
    return { data: null, error };
  }

  return {
    data: data
      .filter(
        ({ number }) => process.env.NODE_ENV === "development" || number < 900,
      )
      .map(({ id, number, main_room }) => ({ id, number, main_room })),
    error: null,
  };
}
