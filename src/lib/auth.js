// Normalize Ghanaian mobile numbers to international format.
export function normalizePhoneNumber(value) {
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

// Convert a mobile number into an internal Firebase login identifier.
export function phoneToAuthEmail(value) {
  const phone = normalizePhoneNumber(value);

  if (!phone) {
    throw new Error("Enter a valid Ghanaian mobile number.");
  }

  return `${phone.slice(1)}@auth.kontabooks.example`;
}

// Validate passwords against the account security requirements.
export function validatePassword(password) {
  return (
    typeof password === "string" &&
    password.length >= 8 &&
    password.length <= 128 &&
    /[a-zA-Z]/.test(password) &&
    /\d/.test(password)
  );
}