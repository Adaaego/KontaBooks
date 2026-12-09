import { httpsCallable } from "firebase/functions";
import { functions } from "../firebase/firebase";

// Cloud Functions for business management.
const updateBusinessProfileCallable = httpsCallable(
  functions,
  "updateBusinessProfile"
);

// Update the authenticated owner's business profile.
export async function updateBusinessProfile(payload) {
  const name = String(payload?.name ?? "").trim();
  const phone = String(payload?.phone ?? "").trim();
  const email = String(payload?.email ?? "").trim();
  const address = String(payload?.address ?? "").trim();

  if (!name || name.length > 150) {
    throw new Error("Enter a valid business name.");
  }

  if (phone.length > 30) {
    throw new Error("Enter a valid business phone number.");
  }

  if (
    email.length > 254 ||
    (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
  ) {
    throw new Error("Enter a valid email address.");
  }

  if (address.length > 500) {
    throw new Error("Business address is too long.");
  }

  try {
    const result = await updateBusinessProfileCallable({
      name,
      phone,
      email,
      address,
    });

    return result.data;
  } catch (error) {
    switch (error?.code) {
      case "functions/unauthenticated":
        throw new Error("Please sign in again.");

      case "functions/permission-denied":
        throw new Error(
          "You do not have permission to update this business."
        );

      case "functions/not-found":
        throw new Error("Business record not found.");

      case "functions/invalid-argument":
      case "functions/failed-precondition":
        throw new Error(error.message);

      default:
        throw new Error(
          "Unable to update your business profile. Please try again."
        );
    }
  }
}