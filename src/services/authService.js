import {
  signInWithEmailAndPassword,
  signOut,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged,
  reauthenticateWithCredential,
  EmailAuthProvider,
} from "firebase/auth";

import { httpsCallable } from "firebase/functions";

import { auth, functions } from "../firebase/firebase";

import {
  normalizePhoneNumber,
  phoneToAuthEmail,
  validatePassword,
} from "../lib/auth";

// Register a business owner and create their business workspace.
export async function registerOwner({
  fullName,
  businessName,
  phoneNumber,
  password,
}) {
  const name = String(fullName ?? "").trim();
  const business = String(businessName ?? "").trim();
  const phone = normalizePhoneNumber(phoneNumber);

  if (!name) {
    throw new Error("Full name is required.");
  }

  if (!business) {
    throw new Error("Business name is required.");
  }

  if (!phone) {
    throw new Error("Enter a valid Ghanaian mobile number.");
  }

  if (!validatePassword(password)) {
    throw new Error("Password does not meet the security requirements.");
  }

  const registerBusinessOwner = httpsCallable(
    functions,
    "registerBusinessOwner"
  );

  // The backend creates the authentication account,
  // business workspace and owner membership.
  await registerBusinessOwner({
    fullName: name,
    businessName: business,
    phoneNumber: phone,
    password,
  });

  return login({
    phoneNumber: phone,
    password,
    rememberMe: false,
  });
}

// Sign in using a mobile number and password.
export async function login({
  phoneNumber,
  password,
  rememberMe = false,
}) {
  const phone = normalizePhoneNumber(phoneNumber);

  if (!phone) {
    throw new Error("Enter a valid Ghanaian mobile number.");
  }

  if (typeof password !== "string" || !password) {
    throw new Error("Password is required.");
  }

  const email = phoneToAuthEmail(phone);

  // Persist sessions only when explicitly requested.
  await setPersistence(
    auth,
    rememberMe
      ? browserLocalPersistence
      : browserSessionPersistence
  );

  const credential = await signInWithEmailAndPassword(
    auth,
    email,
    password
  );

  return credential.user;
}

// Sign out of the current Firebase session.
export async function logout() {
  await signOut(auth);
}

// Subscribe to authentication state changes.
export function subscribeToAuth(callback, onError) {
  if (typeof callback !== "function") {
    throw new Error("An authentication callback is required.");
  }

  return onAuthStateChanged(
    auth,
    callback,
    onError
  );
}

// Return the currently authenticated Firebase user.
export function getCurrentUser() {
  return auth.currentUser;
}

// Verify the current password before sensitive account changes.
export async function reauthenticate(currentPassword) {
  const user = auth.currentUser;

  if (!user || !user.email) {
    throw new Error("You must be signed in.");
  }

  if (
    typeof currentPassword !== "string" ||
    !currentPassword
  ) {
    throw new Error("Enter your current password.");
  }

  const credential = EmailAuthProvider.credential(
    user.email,
    currentPassword
  );

  await reauthenticateWithCredential(user, credential);

  return user;
}

// Change a password through the secure backend.
export async function changePassword({
  currentPassword,
  newPassword,
}) {
  if (!validatePassword(newPassword)) {
    throw new Error(
      "New password does not meet the security requirements."
    );
  }

  if (currentPassword === newPassword) {
    throw new Error(
      "Your new password must be different from your current password."
    );
  }

  await reauthenticate(currentPassword);

  const changeAccountPassword = httpsCallable(
    functions,
    "changeAccountPassword"
  );

  await changeAccountPassword({
    newPassword,
  });

  // Require a fresh session after changing the password.
  await logout();
}

// Convert Firebase errors into user-friendly messages.
export function getAuthErrorMessage(error) {
  const messages = {
    "auth/invalid-credential":
      "Incorrect mobile number or password.",

    "auth/user-not-found":
      "Incorrect mobile number or password.",

    "auth/wrong-password":
      "Incorrect mobile number or password.",

    "auth/invalid-email":
      "Invalid mobile number.",

    "auth/email-already-in-use":
      "Unable to create an account with this mobile number.",

    "auth/weak-password":
      "Please choose a stronger password.",

    "auth/user-disabled":
      "Your account has been disabled. Contact your business owner or support.",

    "auth/too-many-requests":
      "Too many attempts. Please try again later.",

    "auth/network-request-failed":
      "Unable to connect. Check your internet connection.",

    "auth/requires-recent-login":
      "Please sign in again before completing this action.",

    "functions/already-exists":
      "Unable to create an account with this mobile number.",

    "functions/permission-denied":
      "You do not have permission to perform this action.",

    "functions/unauthenticated":
      "Please sign in again.",

    "functions/unavailable":
      "The service is temporarily unavailable. Please try again.",

    "functions/resource-exhausted":
      "Too many requests. Please try again later.",

    "functions/not-found":
      "This service is currently unavailable.",

    "functions/internal":
      "Something went wrong. Please try again.",
  };

  if (messages[error?.code]) {
    return messages[error.code];
  }

  if (error?.code) {
    return "Unable to complete this request. Please try again.";
  }

  return error?.message || "Something went wrong.";
}