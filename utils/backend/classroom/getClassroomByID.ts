// Imports
import getCurrentAcademicYear from "@/utils/helpers/getCurrentAcademicYear";
import logError from "@/utils/helpers/logError";
import { APIClassroom, APICompactClassroom } from "@/utils/types/api/classroom";
import { APIStudent } from "@/utils/types/api/person";
import { BackendReturn } from "@/utils/types/backend";
import { Classroom } from "@/utils/types/classroom";
import { MySKClient } from "@/utils/types/fetch";
import { UserRole } from "@/utils/types/person";
import { sift, sort, unique } from "radash";

/**
 * Retrieves a Classroom by its ID.
 *
 * @param mysk The MySK Client to use.
 * @param id The ID of the Classroom to retrieve.
 *
 * @param options Options.
 * @param options.includeStudents Whether to include the Students in the Classroom.
 *
 * @returns A Backend Return of the Classroom.
 */
export default async function getClassroomByID(
  mysk: MySKClient,
  id: string,
  options?: Partial<{ includeStudents?: boolean }>,
): Promise<BackendReturn<Classroom>> {
  const ownClassroomID =
    mysk.person?.role === UserRole.student ? mysk.person.classroom?.id : null;
  const canReadFull = Boolean(
    mysk.user?.is_admin ||
    (mysk.user && mysk.user.role !== UserRole.student) ||
    ownClassroomID === id,
  );

  async function fetchCompactClassroom(): Promise<BackendReturn<APIClassroom>> {
    const { data, error } = await mysk.fetch<APICompactClassroom>(
      `/v1/classrooms/${id}`,
      { query: { fetch_level: "compact" } },
    );

    if (error || !data) {
      logError("getClassroomByID (compact)", error);
      return { data: null, error: error };
    }

    return {
      data: {
        ...data,
        year: getCurrentAcademicYear(),
        class_advisor: [],
        contacts: [],
      },
      error: null,
    };
  }

  let resolvedClassroom: APIClassroom;

  if (canReadFull) {
    const { data, error } = await mysk.fetch<APIClassroom>(
      `/v1/classrooms/${id}`,
      {
        query: {
          fetch_level: "default",
          descendant_fetch_level: "default",
        },
      },
    );

    if (error || !data) {
      logError("getClassroomByID", error);
      return { data: null, error: error };
    }

    resolvedClassroom = data;
  } else {
    const compact = await fetchCompactClassroom();
    if (compact.error || !compact.data) {
      return { data: null, error: compact.error };
    }
    resolvedClassroom = compact.data;
  }

  let students: Classroom["students"] = [];

  if (options?.includeStudents) {
    const { data: apiStudents, error: apiStudentsError } = await mysk.fetch<
      APIStudent[]
    >("/v1/students", {
      query: {
        fetch_level: "default",
        descendant_fetch_level: "compact",
        filter: { data: { classroom_id: id } },
        pagination: { p: 1, size: 200 },
      },
    });

    if (apiStudentsError || !apiStudents) {
      logError("getClassroomByID (students)", apiStudentsError);
      return { data: null, error: apiStudentsError };
    }

    students = sort(
      sift(
        apiStudents.map((student) => ({
          id: student.id,
          first_name: student.person.first_name,
          middle_name: student.person.middle_name,
          last_name: student.person.last_name,
          nickname: student.person.nickname,
          profile: student.person.profile ?? null,
          class_no: student.class_no ?? 0,
        })),
      ),
      (student) => student.class_no,
    );
  }

  const classAdvisors: Classroom["class_advisors"] = unique(
    sift(
      resolvedClassroom.class_advisor.map((teacher) => {
        if (!teacher.person || !teacher.subject_group) return null;

        return {
          id: teacher.id,
          first_name: teacher.person.first_name,
          middle_name: teacher.person.middle_name,
          last_name: teacher.person.last_name,
          profile: teacher.person.profile ?? null,
          subject_group: {
            id: teacher.subject_group.id,
            name: teacher.subject_group.name,
          },
        };
      }),
    ),
    (teacher) => teacher.id,
  );

  const classroom: Classroom = {
    id: resolvedClassroom.id,
    number: resolvedClassroom.number,
    main_room: resolvedClassroom.main_room,
    year: resolvedClassroom.year,
    class_advisors: classAdvisors,
    contacts: resolvedClassroom.contacts.map((contact) => ({
      id: contact.id,
      name: contact.name
        ? {
            th: contact.name.th ?? "",
            "en-US": contact.name["en-US"] ?? null,
          }
        : null,
      type: contact.type,
      value: contact.value,
      include_parents: null,
      include_students: null,
      include_teachers: null,
    })),
    students,
    subjects: [],
  };

  return { data: classroom, error: null };
}
