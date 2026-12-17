import logError from "@/utils/helpers/logError";
import { APIStudent } from "@/utils/types/api/person";
import { BackendReturn } from "@/utils/types/backend";
import { MySKClient } from "@/utils/types/fetch";
import { Student } from "@/utils/types/person";

/**
 * Get all Students in a Classroom who are having a birthday today.
 *
 * @param mysk The MySK Client to use.
 * @param classroomID The ID of the Classroom to check for birthday Students.
 *
 * @returns A Backend Return with the Students having a birthday today.
 */
export default async function getBirthdayBoysOfClassroom(
  mysk: MySKClient,
  classroomID: string,
): Promise<
  BackendReturn<Pick<Student, "id" | "first_name" | "nickname" | "birthdate">[]>
> {
  const { data, error } = await mysk.fetch<APIStudent[]>("/v1/students", {
    query: {
      fetch_level: "default",
      descendant_fetch_level: "compact",
      filter: {
        data: {
          classroom_id: classroomID,
          birthday_today: true,
        },
      },
    },
  });

  if (!data || error) {
    logError("getBirthdayBoysOfClassroom", error);
    return { data: null, error };
  }

  const students = data.map(({ id, person }) => ({
    id,
    first_name: person.first_name,
    nickname: person.nickname,
    birthdate: person.birthdate,
  }));

  return { data: students, error: null };
}
