const { onCall, HttpsError } = require(
  "firebase-functions/v2/https"
);

const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const {
  getFirestore,
  FieldValue,
} = require("firebase-admin/firestore");

const { defineSecret } = require("firebase-functions/params");
const { timingSafeEqual } = require("node:crypto");

initializeApp();

const auth = getAuth();
const db = getFirestore();

const registrationCode = defineSecret(
  "OWNER_REGISTRATION_CODE"
);

// Normalize Ghanaian mobile numbers.
function normalizePhoneNumber(value) {
  let phone = String(value ?? "")
    .trim()
    .replace(/[\s()-]/g, "");

  if (phone.startsWith("+233")) {
    phone = phone.slice(4);
  } else if (phone.startsWith("233")) {
    phone = phone.slice(3);
  } else if (phone.startsWith("0")) {
    phone = phone.slice(1);
  }

  if (!/^[25]\d{8}$/.test(phone)) {
    return null;
  }

  return `+233${phone}`;
}

// Generate an internal Firebase authentication email.
function phoneToAuthEmail(phoneNumber) {
  return `${phoneNumber.slice(1)}@auth.kontabooks.example`;
}

// Validate password requirements.
function validatePassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    password.length <= 128 &&
    /[a-zA-Z]/.test(password) &&
    /\d/.test(password)
  );
}

// Restrict registration to authorized pilot users.
function validateRegistrationCode(value) {
  if (typeof value !== "string" || value.length > 256) {
    return false;
  }

  const supplied = Buffer.from(value);
  const expected = Buffer.from(registrationCode.value());

  return (
    expected.length > 0 &&
    supplied.length === expected.length &&
    timingSafeEqual(supplied, expected)
  );
}

// Validate and sanitize editable text fields.
function validateText(
  value,
  label,
  maxLength,
  required = false
) {
  if (typeof value !== "string") {
    throw new HttpsError(
      "invalid-argument",
      `${label} must be a valid text value.`
    );
  }

  const cleaned = value.trim();

  if (required && !cleaned) {
    throw new HttpsError(
      "invalid-argument",
      `${label} is required.`
    );
  }

  if (cleaned.length > maxLength) {
    throw new HttpsError(
      "invalid-argument",
      `${label} cannot exceed ${maxLength} characters.`
    );
  }

  return cleaned;
}

// Validate monetary amounts expressed in Ghana cedis.
// Use integer pesewas to verify monetary precision.
function validateMoney(value, label) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0
  ) {
    throw new HttpsError(
      "invalid-argument",
      `${label} must be a valid non-negative amount.`
    );
  }

  const pesewas = Math.round(value * 100);

  if (
    !Number.isSafeInteger(pesewas) ||
    pesewas / 100 !== value
  ) {
    throw new HttpsError(
      "invalid-argument",
      `${label} must be a valid amount with no more than two decimal places.`
    );
  }

  return pesewas / 100;
}

// Verify that the authenticated user is an active business owner.
// Use the same transaction for authorization and subsequent writes.
async function requireBusinessOwner(request, transaction) {
  const userId = request.auth?.uid;

  if (!userId) {
    throw new HttpsError(
      "unauthenticated",
      "Please sign in to continue."
    );
  }

  const userRef = db.collection("users").doc(userId);
  const userSnapshot = await transaction.get(userRef);

  if (!userSnapshot.exists) {
    throw new HttpsError(
      "permission-denied",
      "User profile not found."
    );
  }

  const profile = userSnapshot.data();

  if (
    profile.status !== "active" ||
    typeof profile.businessId !== "string" ||
    !profile.businessId ||
    profile.businessId.includes("/")
  ) {
    throw new HttpsError(
      "permission-denied",
      "Your account does not have an active business workspace."
    );
  }

  if (profile.mustChangePassword === true) {
    throw new HttpsError(
      "failed-precondition",
      "You must change your password before continuing."
    );
  }

  const businessId = profile.businessId;

  const businessRef = db
    .collection("businesses")
    .doc(businessId);

  const membershipRef = businessRef
    .collection("members")
    .doc(userId);

  const [businessSnapshot, membershipSnapshot] =
    await Promise.all([
      transaction.get(businessRef),
      transaction.get(membershipRef),
    ]);

  if (!businessSnapshot.exists) {
    throw new HttpsError(
      "not-found",
      "Business record not found."
    );
  }

  if (!membershipSnapshot.exists) {
    throw new HttpsError(
      "permission-denied",
      "Business membership not found."
    );
  }

  const business = businessSnapshot.data();
  const membership = membershipSnapshot.data();

  if (
    business.status !== "active" ||
    membership.status !== "active" ||
    membership.role !== "owner" ||
    membership.userId !== userId ||
    business.ownerId !== userId
  ) {
    throw new HttpsError(
      "permission-denied",
      "Only an active business owner can perform this action."
    );
  }

  if (membership.mustChangePassword === true) {
    throw new HttpsError(
      "failed-precondition",
      "You must change your password before continuing."
    );
  }

  return {
    userId,
    businessId,
    businessRef,
    membershipRef,
    userRef,
    profile,
    business,
    membership,
  };
}

// Register a business owner and initialize their workspace.
exports.registerBusinessOwner = onCall(
  {
    region: "us-central1",
    maxInstances: 5,
    secrets: [registrationCode],
  },
  async (request) => {
    if (request.auth) {
      throw new HttpsError(
        "failed-precondition",
        "Sign out before registering a new business."
      );
    }

    const data = request.data ?? {};

    if (!validateRegistrationCode(data.registrationCode)) {
      throw new HttpsError(
        "permission-denied",
        "A valid registration code is required."
      );
    }

    const fullName = String(data.fullName ?? "").trim();
    const businessName = String(data.businessName ?? "").trim();

    const phoneNumber = normalizePhoneNumber(
      data.phoneNumber
    );

    const password = data.password;

    // Validate registration details.
    if (!fullName || fullName.length > 120) {
      throw new HttpsError(
        "invalid-argument",
        "Enter a valid full name."
      );
    }

    if (!businessName || businessName.length > 150) {
      throw new HttpsError(
        "invalid-argument",
        "Enter a valid business name."
      );
    }

    if (!phoneNumber) {
      throw new HttpsError(
        "invalid-argument",
        "Enter a valid Ghanaian mobile number."
      );
    }

    if (!validatePassword(password)) {
      throw new HttpsError(
        "invalid-argument",
        "Password must contain at least 8 characters, a letter and a number."
      );
    }

    const email = phoneToAuthEmail(phoneNumber);

    let createdUser = null;

    const businessRef = db.collection("businesses").doc();

    try {
      // Create the Firebase Authentication account.
      createdUser = await auth.createUser({
        email,
        password,
        displayName: fullName,
        disabled: false,
        emailVerified: false,
      });

      const userId = createdUser.uid;
      const businessId = businessRef.id;

      const timestamp = FieldValue.serverTimestamp();

      const userRef = db.collection("users").doc(userId);

      const membershipRef = businessRef
        .collection("members")
        .doc(userId);

      const settingsRef = businessRef
        .collection("settings")
        .doc("general");

      // Create all Firestore records in one atomic batch.
      const batch = db.batch();

      // User profile.
      batch.create(userRef, {
        fullName,
        phoneNumber,
        businessId,
        platformRole: "user",
        status: "active",
        mustChangePassword: false,
        createdAt: timestamp,
        updatedAt: timestamp,
      });

      // Business workspace.
      batch.create(businessRef, {
        name: businessName,
        ownerId: userId,
        phone: phoneNumber,
        email: "",
        address: "",
        currency: "GHS",
        timezone: "Africa/Accra",
        receiptFooter: "Thank you for shopping with us.",
        status: "active",
        createdAt: timestamp,
        updatedAt: timestamp,
      });

      // Business owner membership.
      batch.create(membershipRef, {
        userId,
        name: fullName,
        phoneNumber,
        role: "owner",
        status: "active",
        mustChangePassword: false,
        createdAt: timestamp,
        updatedAt: timestamp,
      });

      // Default business settings.
      batch.create(settingsRef, {
        minimumReceiptValue: 0,
        receiptPaperSize: "80mm",
        createdAt: timestamp,
        updatedAt: timestamp,
      });

      await batch.commit();

      return {
        success: true,
        userId,
        businessId,
      };
    } catch (error) {
      // Firebase Authentication and Firestore do not share
      // a transaction. Check whether registration committed
      // before attempting to remove an incomplete account.
      if (createdUser) {
        try {
          const profile = await db
            .collection("users")
            .doc(createdUser.uid)
            .get();

          if (
            profile.exists &&
            profile.data().businessId === businessRef.id
          ) {
            return {
              success: true,
              userId: createdUser.uid,
              businessId: businessRef.id,
            };
          }

          if (!profile.exists) {
            await auth.deleteUser(createdUser.uid);
          }
        } catch (cleanupError) {
          console.error("Registration reconciliation required", {
            userId: createdUser.uid,
            businessId: businessRef.id,
            code: cleanupError.code,
          });
        }
      }

      if (error.code === "auth/email-already-exists") {
        throw new HttpsError(
          "already-exists",
          "An account already exists with this phone number."
        );
      }

      console.error("Business registration failed", {
        code: error.code,
      });

      throw new HttpsError(
        "internal",
        "Unable to complete registration. Please try again."
      );
    }
  }
);

// Update the authenticated owner's business profile.
exports.updateBusinessProfile = onCall(
  {
    region: "us-central1",
    maxInstances: 5,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "Please sign in to continue."
      );
    }

    const data = request.data ?? {};

    // Validate only the fields that owners are allowed to edit.
    const name = validateText(
      data.name,
      "Business name",
      150,
      true
    );

    const phone = validateText(
      data.phone ?? "",
      "Business phone number",
      30
    );

    const email = validateText(
      data.email ?? "",
      "Business email address",
      254
    );

    const address = validateText(
      data.address ?? "",
      "Business address",
      500
    );

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      throw new HttpsError(
        "invalid-argument",
        "Enter a valid business email address."
      );
    }

    try {
      return await db.runTransaction(async (transaction) => {
        const {
          userId,
          businessId,
          businessRef,
        } = await requireBusinessOwner(
          request,
          transaction
        );

        // Update only approved business profile fields.
        // Authentication details and ownership remain unchanged.
        transaction.update(businessRef, {
          name,
          phone,
          email,
          address,
          updatedAt: FieldValue.serverTimestamp(),
          updatedBy: userId,
        });

        return {
          success: true,
          businessId,
        };
      });
    } catch (error) {
      if (error instanceof HttpsError) {
        throw error;
      }

      console.error("Business profile update failed", {
        userId: request.auth.uid,
        code: error.code,
      });

      throw new HttpsError(
        "internal",
        "Unable to update your business profile. Please try again."
      );
    }
  }
);

// Update the authenticated owner's receipt preferences.
exports.updateReceiptSettings = onCall(
  {
    region: "us-central1",
    maxInstances: 5,
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "Please sign in to continue."
      );
    }

    const data = request.data ?? {};

    const minimumReceiptValue = validateMoney(
      data.minimumReceiptValue,
      "Minimum receipt amount"
    );

    const receiptFooter = validateText(
      data.receiptFooter,
      "Receipt footer",
      250
    );

    try {
      return await db.runTransaction(async (transaction) => {
        const {
          userId,
          businessId,
          businessRef,
        } = await requireBusinessOwner(
          request,
          transaction
        );

        const settingsRef = businessRef
          .collection("settings")
          .doc("general");

        const settingsSnapshot = await transaction.get(
          settingsRef
        );

        if (!settingsSnapshot.exists) {
          throw new HttpsError(
            "not-found",
            "Business settings could not be found."
          );
        }

        const timestamp = FieldValue.serverTimestamp();

        // Update the receipt footer on the business record.
        transaction.update(businessRef, {
          receiptFooter,
          updatedAt: timestamp,
          updatedBy: userId,
        });

        // Update receipt printing preferences.
        // Paper width remains fixed at 80mm.
        transaction.update(settingsRef, {
          minimumReceiptValue,
          updatedAt: timestamp,
          updatedBy: userId,
        });

        return {
          success: true,
          businessId,
          minimumReceiptValue,
          receiptFooter,
        };
      });
    } catch (error) {
      if (error instanceof HttpsError) {
        throw error;
      }

      console.error("Receipt settings update failed", {
        userId: request.auth.uid,
        code: error.code,
      });

      throw new HttpsError(
        "internal",
        "Unable to update receipt settings. Please try again."
      );
    }
  }
);

// Initialize staff management Cloud Functions.
const { createStaffFunctions } = require("./staff");

const staffFunctions = createStaffFunctions({
  auth,
  db,
  requireBusinessOwner,
  normalizePhoneNumber,
  phoneToAuthEmail,
  validateText,
});

exports.createStaffAccount =
  staffFunctions.createStaffAccount;

exports.resetStaffPassword =
  staffFunctions.resetStaffPassword;

exports.updateMemberStatus =
  staffFunctions.updateMemberStatus;

// Initialize password management Cloud Functions.
const { createPasswordFunctions } = require("./password");

const passwordFunctions = createPasswordFunctions({
  auth,
  db,
});

exports.changeAccountPassword =
  passwordFunctions.changeAccountPassword;