const { onCall, HttpsError } = require(
  "firebase-functions/v2/https"
);

const { FieldValue } = require("firebase-admin/firestore");
const { randomBytes } = require("node:crypto");

const FUNCTION_OPTIONS = {
  region: "us-central1",
  maxInstances: 5,
};

const STAFF_ROLES = ["manager", "attendant"];

// Initialize password management using shared Firebase instances.
function createPasswordFunctions({ auth, db }) {
  // Validate the new password against the account password policy.
  function validateNewPassword(password) {
    if (
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128 ||
      !/[a-zA-Z]/.test(password) ||
      !/\d/.test(password)
    ) {
      throw new HttpsError(
        "invalid-argument",
        "Your password must contain at least 8 characters, one letter and one number."
      );
    }
  }

  // Require recent authentication before changing credentials.
  function requireRecentAuthentication(request) {
    const authTime = request.auth?.token?.auth_time;
    const currentTime = Math.floor(Date.now() / 1000);

    if (
      !Number.isFinite(authTime) ||
      authTime > currentTime ||
      currentTime - authTime > 300
    ) {
      throw new HttpsError(
        "failed-precondition",
        "Please verify your current password before continuing."
      );
    }
  }

  // Verify the employee and their business membership.
  async function requireActiveStaff(transaction, userId) {
    const userRef = db.collection("users").doc(userId);
    const userSnapshot = await transaction.get(userRef);

    if (!userSnapshot.exists) {
      throw new HttpsError(
        "not-found",
        "Your account profile could not be found."
      );
    }

    const profile = userSnapshot.data();
    const businessId = profile.businessId;

    if (
      profile.status !== "active" ||
      profile.platformRole !== "user" ||
      typeof businessId !== "string" ||
      !businessId ||
      businessId.includes("/")
    ) {
      throw new HttpsError(
        "permission-denied",
        "Your account is not active."
      );
    }

    const businessRef = db
      .collection("businesses")
      .doc(businessId);

    const memberRef = businessRef
      .collection("members")
      .doc(userId);

    const [businessSnapshot, memberSnapshot] =
      await Promise.all([
        transaction.get(businessRef),
        transaction.get(memberRef),
      ]);

    if (!businessSnapshot.exists || !memberSnapshot.exists) {
      throw new HttpsError(
        "permission-denied",
        "Your business membership could not be verified."
      );
    }

    const business = businessSnapshot.data();
    const member = memberSnapshot.data();

    if (
      business.status !== "active" ||
      member.status !== "active" ||
      member.userId !== userId ||
      !STAFF_ROLES.includes(member.role)
    ) {
      throw new HttpsError(
        "permission-denied",
        "Your staff account does not have access."
      );
    }

    return {
      userRef,
      memberRef,
      profile,
      member,
    };
  }

  // Change a temporary staff password and unlock workspace access.
  const changeAccountPassword = onCall(
    FUNCTION_OPTIONS,
    async (request) => {
      if (!request.auth) {
        throw new HttpsError(
          "unauthenticated",
          "Please sign in to continue."
        );
      }

      requireRecentAuthentication(request);

      const userId = request.auth.uid;
      const newPassword = request.data?.newPassword;

      validateNewPassword(newPassword);

      const operationId = randomBytes(16).toString("hex");

      let account = null;

      try {
        // Verify that the authentication account is still active
        // and that the session has not been revoked.
        const authUser = await auth.getUser(userId);

        const validSince = Math.floor(
          new Date(authUser.tokensValidAfterTime).getTime() / 1000
        );

        if (
          authUser.disabled ||
          !Number.isFinite(validSince) ||
          request.auth.token.auth_time < validSince
        ) {
          throw new HttpsError(
            "unauthenticated",
            "Your session has expired. Please sign in again."
          );
        }

        // Lock the account to prevent simultaneous password
        // resets, status changes or password changes.
        account = await db.runTransaction(
          async (transaction) => {
            const staff = await requireActiveStaff(
              transaction,
              userId
            );

            if (
              staff.profile.pendingAccountOperation ||
              staff.member.pendingAccountOperation
            ) {
              throw new HttpsError(
                "failed-precondition",
                "An account operation is already pending. Please contact your business owner."
              );
            }

            if (
              staff.profile.mustChangePassword !== true &&
              staff.member.mustChangePassword !== true
            ) {
              throw new HttpsError(
                "failed-precondition",
                "Your account does not require a temporary password change."
              );
            }

            const updates = {
              mustChangePassword: true,
              pendingAccountOperation: {
                id: operationId,
                type: "password-change",
                startedAt: FieldValue.serverTimestamp(),
                startedBy: userId,
              },
              updatedAt: FieldValue.serverTimestamp(),
              updatedBy: userId,
            };

            transaction.update(staff.userRef, updates);
            transaction.update(staff.memberRef, updates);

            return staff;
          }
        );

        // Update the Firebase Authentication password.
        await auth.updateUser(userId, {
          password: newPassword,
        });

        // Invalidate existing refresh tokens before granting access.
        await auth.revokeRefreshTokens(userId);

        // Clear the password restriction only after the
        // authentication update completes successfully.
        await db.runTransaction(async (transaction) => {
          const staff = await requireActiveStaff(
            transaction,
            userId
          );

          if (
            staff.profile.pendingAccountOperation?.id !==
              operationId ||
            staff.member.pendingAccountOperation?.id !==
              operationId
          ) {
            throw new HttpsError(
              "failed-precondition",
              "The password change operation could not be verified."
            );
          }

          const timestamp = FieldValue.serverTimestamp();

          const updates = {
            mustChangePassword: false,
            pendingAccountOperation: FieldValue.delete(),
            passwordChangedAt: timestamp,
            updatedAt: timestamp,
            updatedBy: userId,
          };

          transaction.update(staff.userRef, updates);
          transaction.update(staff.memberRef, updates);
        });

        return {
          success: true,
          requiresLogin: true,
        };
      } catch (error) {
        if (error instanceof HttpsError) {
          throw error;
        }

        // Never log passwords or authentication credentials.
        console.error("Account password change failed", {
          userId,
          operationId: account ? operationId : null,
          code: error.code,
        });

        throw new HttpsError(
          "internal",
          account
            ? "Unable to complete the password change. Please contact your business owner."
            : "Unable to change your password. Please try again."
        );
      }
    }
  );

  return { changeAccountPassword };
}

module.exports = { createPasswordFunctions };