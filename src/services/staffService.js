import {
  collection,
  onSnapshot,
} from "firebase/firestore";

import { httpsCallable } from "firebase/functions";

import { db, functions } from "../firebase/firebase";

import { normalizePhoneNumber } from "../lib/auth";

// Supported employee roles.
const STAFF_ROLES = ["manager", "attendant"];

// Cloud Functions for staff management.
const createStaffCallable = httpsCallable(
  functions,
  "createStaffAccount"
);

const resetStaffPasswordCallable = httpsCallable(
  functions,
  "resetStaffPassword"
);

const updateMemberStatusCallable = httpsCallable(
  functions,
  "updateMemberStatus"
);

// Convert backend errors into user-friendly messages.
function getStaffError(error, fallbackMessage) {
  switch (error?.code) {
    case "functions/unauthenticated":
      return new Error("Please sign in again.");

    case "functions/permission-denied":
      return new Error(
        "You do not have permission to manage staff accounts."
      );

    case "functions/already-exists":
      return new Error(
        "An account already exists with this phone number."
      );

    case "functions/not-found":
      return new Error("Staff account could not be found.");

    case "functions/invalid-argument":
    case "functions/failed-precondition":
      return new Error(error.message);

    case "functions/unavailable":
      return new Error(
        "The service is temporarily unavailable. Please try again."
      );

    default:
      return new Error(fallbackMessage);
  }
}

// Validate a Firestore document identifier.
function validateId(value, label) {
  if (
    typeof value !== "string" ||
    !value ||
    value.includes("/") ||
    value !== value.trim()
  ) {
    throw new Error(`A valid ${label} is required.`);
  }

  return value;
}

// Subscribe to all members of a business.
// Firestore rules restrict this subscription to business owners.
export function subscribeToStaff(
  businessId,
  onNext,
  onError
) {
  validateId(businessId, "business ID");

  const membersRef = collection(
    db,
    "businesses",
    businessId,
    "members"
  );

  return onSnapshot(
    membersRef,
    (snapshot) => {
      const members = snapshot.docs.map((document) => ({
        ...document.data(),
        id: document.id,
      }));

      // Display the owner first, followed by active staff
      // and then inactive staff in alphabetical order.
      members.sort((a, b) => {
        const ownerOrder =
          Number(b.role === "owner") -
          Number(a.role === "owner");

        if (ownerOrder !== 0) {
          return ownerOrder;
        }

        const statusOrder =
          Number(b.status === "active") -
          Number(a.status === "active");

        if (statusOrder !== 0) {
          return statusOrder;
        }

        return String(a.name ?? "").localeCompare(
          String(b.name ?? "")
        );
      });

      onNext(members);
    },
    (error) => {
      onError?.(
        new Error(
          error.code === "permission-denied"
            ? "You do not have permission to view staff accounts."
            : "Unable to load staff accounts."
        )
      );
    }
  );
}

// Create an employee account within the owner's business.
export async function createStaffAccount(payload) {
  const name = String(payload?.name ?? "").trim();

  const phoneNumber = normalizePhoneNumber(
    payload?.phoneNumber
  );

  const role = payload?.role;

  if (!name || name.length > 120) {
    throw new Error("Enter a valid staff name.");
  }

  if (!phoneNumber) {
    throw new Error("Enter a valid Ghanaian mobile number.");
  }

  if (!STAFF_ROLES.includes(role)) {
    throw new Error("Select a valid staff role.");
  }

  try {
    const result = await createStaffCallable({
      name,
      phoneNumber,
      role,
    });

    // The backend returns the temporary password once.
    // Never persist it in Firestore or local storage.
    return result.data;
  } catch (error) {
    throw getStaffError(
      error,
      "Unable to create the staff account. Please try again."
    );
  }
}

// Generate a new temporary password for an existing employee.
export async function resetStaffPassword(memberId) {
  validateId(memberId, "staff member ID");

  try {
    const result = await resetStaffPasswordCallable({
      memberId,
    });

    return result.data;
  } catch (error) {
    throw getStaffError(
      error,
      "Unable to reset the staff password. Please try again."
    );
  }
}

// Activate or deactivate an existing employee account.
export async function updateMemberStatus(memberId, status) {
  validateId(memberId, "staff member ID");

  if (!["active", "inactive"].includes(status)) {
    throw new Error("Select a valid account status.");
  }

  try {
    const result = await updateMemberStatusCallable({
      memberId,
      status,
    });

    return result.data;
  } catch (error) {
    throw getStaffError(
      error,
      "Unable to update the staff account. Please try again."
    );
  }
}