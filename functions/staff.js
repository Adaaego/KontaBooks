const { onCall, HttpsError } = require(
  "firebase-functions/v2/https"
);

const { FieldValue } = require("firebase-admin/firestore");
const { randomBytes, randomInt } = require("node:crypto");

const STAFF_ROLES = ["manager", "attendant"];

const FUNCTION_OPTIONS = {
  region: "us-central1",
  maxInstances: 5,
};

// Generate a secure temporary password containing
// uppercase letters, lowercase letters and numbers.
function generateTemporaryPassword() {
  return `Kb${randomInt(1000, 10000)}${randomBytes(12).toString("hex")}`;
}

// Validate a staff member document ID.
function validateMemberId(value) {
  if (
    typeof value !== "string" ||
    !value ||
    value.includes("/") ||
    value !== value.trim() ||
    value.length > 128
  ) {
    throw new HttpsError(
      "invalid-argument",
      "A valid staff member ID is required."
    );
  }

  return value;
}

// Preserve expected callable errors without exposing
// internal Firebase errors to the client.
function handleStaffError(error, message, context = {}) {
  if (error instanceof HttpsError) {
    throw error;
  }

  if (error.code === "auth/email-already-exists") {
    throw new HttpsError(
      "already-exists",
      "An account already exists with this phone number."
    );
  }

  if (error.code === "auth/user-not-found") {
    throw new HttpsError(
      "not-found",
      "Staff authentication account could not be found."
    );
  }

  console.error(message, {
    ...context,
    code: error.code,
  });

  throw new HttpsError("internal", message);
}

// Initialize staff management functions using shared
// Firebase instances and authorization helpers.
function createStaffFunctions({
  auth,
  db,
  requireBusinessOwner,
  normalizePhoneNumber,
  phoneToAuthEmail,
  validateText,
}) {
  // Verify that the target employee belongs to the
  // authenticated owner's business.
  async function requireStaffMember(
    request,
    transaction,
    memberId
  ) {
    const owner = await requireBusinessOwner(
      request,
      transaction
    );

    if (memberId === owner.userId) {
      throw new HttpsError(
        "permission-denied",
        "You cannot manage your own account through staff settings."
      );
    }

    const memberRef = owner.businessRef
      .collection("members")
      .doc(memberId);

    const staffUserRef = db
      .collection("users")
      .doc(memberId);

    const [memberSnapshot, userSnapshot] =
      await Promise.all([
        transaction.get(memberRef),
        transaction.get(staffUserRef),
      ]);

    if (!memberSnapshot.exists || !userSnapshot.exists) {
      throw new HttpsError(
        "not-found",
        "Staff account could not be found."
      );
    }

    const member = memberSnapshot.data();
    const staffUser = userSnapshot.data();

    if (
      !STAFF_ROLES.includes(member.role) ||
      member.userId !== memberId ||
      staffUser.businessId !== owner.businessId ||
      staffUser.platformRole !== "user"
    ) {
      throw new HttpsError(
        "permission-denied",
        "This account cannot be managed as a staff account."
      );
    }

    return {
      ...owner,
      memberId,
      memberRef,
      staffUserRef,
      member,
      staffUser,
    };
  }

  // Create a manager or attendant account.
  const createStaffAccount = onCall(
    FUNCTION_OPTIONS,
    async (request) => {
      if (!request.auth) {
        throw new HttpsError(
          "unauthenticated",
          "Please sign in to continue."
        );
      }

      const data = request.data ?? {};

      const name = validateText(
        data.name,
        "Staff name",
        120,
        true
      );

      const phoneNumber = normalizePhoneNumber(
        data.phoneNumber
      );

      const role = data.role;

      if (!phoneNumber) {
        throw new HttpsError(
          "invalid-argument",
          "Enter a valid Ghanaian mobile number."
        );
      }

      if (!STAFF_ROLES.includes(role)) {
        throw new HttpsError(
          "invalid-argument",
          "Select a valid staff role."
        );
      }

      let createdUser = null;
      let businessId = null;

      const temporaryPassword =
        generateTemporaryPassword();

      try {
        // Authorize before creating an authentication account.
        const owner = await db.runTransaction(
          (transaction) =>
            requireBusinessOwner(request, transaction)
        );

        businessId = owner.businessId;

        createdUser = await auth.createUser({
          email: phoneToAuthEmail(phoneNumber),
          password: temporaryPassword,
          displayName: name,
          emailVerified: false,
          disabled: false,
        });

        const memberId = createdUser.uid;

        // Recheck authorization and create both Firestore
        // records atomically.
        await db.runTransaction(async (transaction) => {
          const currentOwner = await requireBusinessOwner(
            request,
            transaction
          );

          if (currentOwner.businessId !== businessId) {
            throw new HttpsError(
              "permission-denied",
              "Your business workspace has changed."
            );
          }

          const timestamp = FieldValue.serverTimestamp();

          const staffUserRef = db
            .collection("users")
            .doc(memberId);

          const memberRef = currentOwner.businessRef
            .collection("members")
            .doc(memberId);

          transaction.create(staffUserRef, {
            fullName: name,
            phoneNumber,
            businessId,
            platformRole: "user",
            status: "active",
            mustChangePassword: true,
            createdAt: timestamp,
            createdBy: currentOwner.userId,
            updatedAt: timestamp,
            updatedBy: currentOwner.userId,
          });

          transaction.create(memberRef, {
            userId: memberId,
            name,
            phoneNumber,
            role,
            status: "active",
            mustChangePassword: true,
            createdAt: timestamp,
            createdBy: currentOwner.userId,
            updatedAt: timestamp,
            updatedBy: currentOwner.userId,
          });
        });

        return {
          success: true,
          memberId,
          businessId,
          name,
          phoneNumber,
          role,
          temporaryPassword,
        };
      } catch (error) {
        // Reconcile authentication accounts if Firestore
        // creation fails or its result is uncertain.
        if (createdUser) {
          try {
            const profile = await db
              .collection("users")
              .doc(createdUser.uid)
              .get();

            if (
              profile.exists &&
              profile.data().businessId === businessId
            ) {
              return {
                success: true,
                memberId: createdUser.uid,
                businessId,
                name,
                phoneNumber,
                role,
                temporaryPassword,
              };
            }

            if (!profile.exists) {
              await auth.deleteUser(createdUser.uid);
            }
          } catch (cleanupError) {
            console.error(
              "Staff account reconciliation required",
              {
                memberId: createdUser.uid,
                businessId,
                code: cleanupError.code,
              }
            );
          }
        }

        handleStaffError(
          error,
          "Unable to create the staff account. Please try again.",
          { ownerId: request.auth.uid }
        );
      }
    }
  );

  // Lock an account while performing an operation that
  // affects both Firebase Authentication and Firestore.
  async function beginStaffOperation(
    request,
    memberId,
    operation,
    prepare
  ) {
    return db.runTransaction(async (transaction) => {
      const staff = await requireStaffMember(
        request,
        transaction,
        memberId
      );

      if (
        staff.member.pendingAccountOperation ||
        staff.staffUser.pendingAccountOperation
      ) {
        throw new HttpsError(
          "failed-precondition",
          "An account operation is already pending. Contact support if it does not complete."
        );
      }

      const changes = prepare(staff);

      const operationId = randomBytes(16).toString("hex");

      const metadata = {
        pendingAccountOperation: {
          id: operationId,
          type: operation,
          startedAt: FieldValue.serverTimestamp(),
          startedBy: staff.userId,
        },
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: staff.userId,
      };

      transaction.update(staff.memberRef, {
        ...changes,
        ...metadata,
      });

      transaction.update(staff.staffUserRef, {
        ...changes,
        ...metadata,
      });

      return {
        ...staff,
        operationId,
      };
    });
  }

  // Complete an account operation and remove its lock.
  async function completeStaffOperation(staff, changes) {
    await db.runTransaction(async (transaction) => {
      const [memberSnapshot, userSnapshot] =
        await Promise.all([
          transaction.get(staff.memberRef),
          transaction.get(staff.staffUserRef),
        ]);

      if (!memberSnapshot.exists || !userSnapshot.exists) {
        throw new HttpsError(
          "not-found",
          "Staff account could not be found."
        );
      }

      if (
        memberSnapshot.data().pendingAccountOperation?.id !==
          staff.operationId ||
        userSnapshot.data().pendingAccountOperation?.id !==
          staff.operationId
      ) {
        throw new HttpsError(
          "failed-precondition",
          "The account operation could not be verified."
        );
      }

      const updates = {
        ...changes,
        pendingAccountOperation: FieldValue.delete(),
        updatedAt: FieldValue.serverTimestamp(),
        updatedBy: staff.userId,
      };

      transaction.update(staff.memberRef, updates);
      transaction.update(staff.staffUserRef, updates);
    });
  }

  // Reset an employee's password and invalidate
  // their existing refresh tokens.
  const resetStaffPassword = onCall(
    FUNCTION_OPTIONS,
    async (request) => {
      if (!request.auth) {
        throw new HttpsError(
          "unauthenticated",
          "Please sign in to continue."
        );
      }

      const memberId = validateMemberId(
        request.data?.memberId
      );

      const temporaryPassword =
        generateTemporaryPassword();

      let staff = null;

      try {
        staff = await beginStaffOperation(
          request,
          memberId,
          "password-reset",
          (target) => {
            if (
              target.member.status !== "active" ||
              target.staffUser.status !== "active"
            ) {
              throw new HttpsError(
                "failed-precondition",
                "Activate this staff account before resetting its password."
              );
            }

            // Block workspace access before changing
            // authentication credentials.
            return {
              status: "inactive",
              mustChangePassword: true,
            };
          }
        );

        await auth.updateUser(memberId, {
          disabled: true,
          password: temporaryPassword,
        });

        await auth.revokeRefreshTokens(memberId);

        await auth.updateUser(memberId, {
          disabled: false,
        });

        await completeStaffOperation(staff, {
          status: "active",
          mustChangePassword: true,
          passwordResetAt: FieldValue.serverTimestamp(),
          passwordResetBy: staff.userId,
        });

        return {
          success: true,
          memberId,
          name: staff.member.name,
          phoneNumber: staff.member.phoneNumber,
          temporaryPassword,
        };
      } catch (error) {
        // Leave incomplete operations locked and access
        // restricted rather than restoring uncertain state.
        handleStaffError(
          error,
          "Unable to reset the staff password. Please contact support if the account remains unavailable.",
          {
            memberId,
            operationId: staff?.operationId,
          }
        );
      }
    }
  );

  // Activate or deactivate an employee without deleting
  // their account or historical business records.
  const updateMemberStatus = onCall(
    FUNCTION_OPTIONS,
    async (request) => {
      if (!request.auth) {
        throw new HttpsError(
          "unauthenticated",
          "Please sign in to continue."
        );
      }

      const memberId = validateMemberId(
        request.data?.memberId
      );

      const status = request.data?.status;

      if (!["active", "inactive"].includes(status)) {
        throw new HttpsError(
          "invalid-argument",
          "Select a valid account status."
        );
      }

      let staff = null;

      try {
        staff = await beginStaffOperation(
          request,
          memberId,
          "status-update",
          () => ({
            // Keep workspace access blocked until the
            // authentication operation completes.
            status: "inactive",
          })
        );

        if (status === "inactive") {
          await auth.updateUser(memberId, {
            disabled: true,
          });

          await auth.revokeRefreshTokens(memberId);
        } else {
          await auth.revokeRefreshTokens(memberId);

          await auth.updateUser(memberId, {
            disabled: false,
          });
        }

        await completeStaffOperation(staff, {
          status,
          statusChangedAt: FieldValue.serverTimestamp(),
          statusChangedBy: staff.userId,
        });

        return {
          success: true,
          memberId,
          status,
        };
      } catch (error) {
        handleStaffError(
          error,
          "Unable to update the staff account. Please contact support if the account remains unavailable.",
          {
            memberId,
            operationId: staff?.operationId,
          }
        );
      }
    }
  );

  return {
    createStaffAccount,
    resetStaffPassword,
    updateMemberStatus,
  };
}

module.exports = { createStaffFunctions };