import { APITeacher } from "@/utils/types/api/person";
import { ContactType } from "@/utils/types/contact";

/**
 * A Contact from the MySK API.
 */
export type APIContact = {
  id: string;
  name: { th?: string | null; "en-US"?: string | null } | null;
  type: ContactType;
  value: string;
};

/**
 * A compact Classroom from the MySK API.
 */
export type APICompactClassroom = {
  id: string;
  number: number;
  main_room: string | null;
};

/**
 * A Classroom from the MySK API.
 */
export type APIClassroom = APICompactClassroom & {
  year: number;
  class_advisor: APITeacher[];
  contacts: APIContact[];
};
