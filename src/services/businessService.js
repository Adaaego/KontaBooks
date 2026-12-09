import { doc, onSnapshot } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { db, functions } from "../firebase/firebase";

// Cloud Functions for business management.
const updateBusinessProfileCallable = httpsCallable(
  functions,
  "updateBusinessProfile"
);

const updateReceiptSettingsCallable = httpsCallable(
  functions,
  "updateReceiptSettings"
);

// Convert backend errors into user-friendly messages.
function getBusinessError(error, fallbackMessage) {
  switch (error?.code) {
    case "functions/unauthenticated":
      return new Error("Please sign in again.");

    case "functions/permission-denied":
      return new Error(
        "You do not have permission to perform this action."
      );

    case "functions/not-found":
      return new Error("Business or settings record not found.");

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

// Subscribe to the business's general settings.
export function subscribeToBusinessSettings(
  businessId,
  onNext,
  onError
) {
  if (
    typeof businessId !== "string" ||
    !businessId ||
    businessId.includes("/")
  ) {
    throw new Error("A valid business ID is required.");
  }

  const settingsRef = doc(
    db,
    "businesses",
    businessId,
    "settings",
    "general"
  );

  return onSnapshot(
    settingsRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onError?.(
          new Error("Business settings could not be found.")
        );

        return;
      }

      onNext({
        ...snapshot.data(),
        id: snapshot.id,
      });
    },
    (error) => {
      onError?.(
        new Error(
          error.code === "permission-denied"
            ? "You do not have permission to view these settings."
            : "Unable to load business settings."
        )
      );
    }
  );
}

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
    throw getBusinessError(
      error,
      "Unable to update your business profile. Please try again."
    );
  }
}

// Update the business's receipt printing preferences.
export async function updateReceiptSettings(payload) {
  const minimumReceiptValue = payload?.minimumReceiptValue;

  const receiptFooter = String(
    payload?.receiptFooter ?? ""
  ).trim();

  // Validate monetary precision using integer pesewas.
  const minimumPesewas = Math.round(
    minimumReceiptValue * 100
  );

  if (
    typeof minimumReceiptValue !== "number" ||
    !Number.isFinite(minimumReceiptValue) ||
    minimumReceiptValue < 0 ||
    !Number.isSafeInteger(minimumPesewas) ||
    minimumPesewas / 100 !== minimumReceiptValue
  ) {
    throw new Error(
      "Enter a valid minimum receipt amount with no more than two decimal places."
    );
  }

  if (receiptFooter.length > 250) {
    throw new Error(
      "Receipt footer cannot exceed 250 characters."
    );
  }

  try {
    const result = await updateReceiptSettingsCallable({
      minimumReceiptValue: minimumPesewas / 100,
      receiptFooter,
    });

    return result.data;
  } catch (error) {
    throw getBusinessError(
      error,
      "Unable to update receipt settings. Please try again."
    );
  }
}