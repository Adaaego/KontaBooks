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