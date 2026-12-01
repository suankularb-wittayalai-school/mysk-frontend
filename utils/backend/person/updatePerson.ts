import logError from "@/utils/helpers/logError";
import { BackendReturn, DatabaseClient } from "@/utils/types/backend";
import { MySKClient } from "@/utils/types/fetch";
import { ShirtSize, Student, Teacher, UserRole } from "@/utils/types/person";

/**
 * Updates a Person's data.
 *
 * @param supabase The Supabase Client to use.
 * @param mysk The MySK Client to use.
 * @param form The form data.
 * @param person The Person to update.
 *
 * @returns A Backend Return.
 */
export async function updatePerson(
  supabase: DatabaseClient,
  mysk: MySKClient,
  form: {
    prefixTH: string;
    firstNameTH: string;
    middleNameTH: string;
    lastNameTH: string;
    nicknameTH: string;
    prefixEN: string;
    firstNameEN: string;
    middleNameEN: string;
    lastNameEN: string;
    nicknameEN: string;
    subjectGroup: number;
    classAdvisorAt: string;
    birthdate: string;
    allergies: string[];
    shirtSize: ShirtSize;
    pantsSize: string;
  },
  person: Student | Teacher,
): Promise<BackendReturn> {
  const personData = {
    prefix: {
      th: form.prefixTH,
      "en-US": form.prefixEN,
    },
    first_name: {
      th: form.firstNameTH,
      "en-US": form.firstNameEN,
    },
    last_name: {
      th: form.lastNameTH,
      "en-US": form.lastNameEN,
    },
    middle_name: {
      th: form.middleNameTH,
      "en-US": form.middleNameEN,
    },
    nickname: {
      th: form.nicknameTH,
      "en-US": form.nicknameEN,
    },
    birthdate: form.birthdate || null,
    allergies: Array.isArray(form.allergies) ? form.allergies : [],
    shirt_size: form.shirtSize ?? null,
    pants_size: form.pantsSize,
  };

  const isTeacher = person.role === UserRole.teacher;
  const teacherData: Partial<{ subject_group_id: number; advisor_at: number }> =
    {};

  if (isTeacher) {
    if (typeof form.subjectGroup === "number")
      teacherData.subject_group_id = form.subjectGroup;

    if (form.classAdvisorAt) {
      const advisorAt = Number(form.classAdvisorAt);
      if (!Number.isNaN(advisorAt)) teacherData.advisor_at = advisorAt;
    }
  }

  const { error } = await mysk.fetch(
    isTeacher ? `/v1/teachers/${person.id}` : `/v1/students/${person.id}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        data: {
          person: personData,
          ...(isTeacher ? { teacher: teacherData } : {}),
        },
        fetch_level: "default",
        descendant_fetch_level: "compact",
      }),
    },
  );

  if (error) {
    logError("updatePerson", error);
    return { data: null, error };
  }

  // TODO: Remove this fallback once the API supports setting `advisor_at` to
  // null to remove a class advisor.
  if (isTeacher && !form.classAdvisorAt && person.class_advisor_at) {
    const { error: advisorError } = await supabase
      .from("classroom_advisors")
      .delete()
      .eq("teacher_id", person.id)
      .eq("classroom_id", person.class_advisor_at.id);

    if (advisorError) {
      logError("updatePerson (remove advisor)", advisorError);
      return { data: null, error: advisorError };
    }
  }

  return { data: null, error: null };
}
