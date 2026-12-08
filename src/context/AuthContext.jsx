import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { doc, onSnapshot } from "firebase/firestore";

import { db } from "../firebase/firebase";

import {
  login,
  logout,
  registerOwner,
  subscribeToAuth,
  changePassword,
  getAuthErrorMessage,
} from "../services/authService";

import {
  ROLES,
  isBusinessRole,
  getRoleLabel,
  getRolePermissions,
} from "../config/permissions";

const AuthContext = createContext(null);

const initialSession = {
  user: null,
  profile: null,
  business: null,
  membership: null,
  loading: true,
  error: null,
};

function AuthProvider({ children }) {
  const [session, setSession] = useState(initialSession);

  useEffect(() => {
    let unsubscribeProfile = null;
    let unsubscribeMembership = null;
    let unsubscribeBusiness = null;

    let generation = 0;
    let workspaceGeneration = 0;
    let businessGeneration = 0;
    let disposed = false;

    // Remove the business subscription.
    function clearBusinessListener() {
      businessGeneration += 1;

      unsubscribeBusiness?.();
      unsubscribeBusiness = null;
    }

    // Remove all workspace subscriptions.
    function clearWorkspaceListeners() {
      workspaceGeneration += 1;

      unsubscribeMembership?.();
      unsubscribeMembership = null;

      clearBusinessListener();
    }

    // Remove all account and workspace subscriptions.
    function clearProfileListeners() {
      unsubscribeProfile?.();
      unsubscribeProfile = null;

      clearWorkspaceListeners();
    }

    // Remove workspace access when session validation fails.
    function handleSessionError(user, message) {
      setSession({
        ...initialSession,
        user,
        loading: false,
        error: message,
      });
    }

    // Listen for Firebase authentication changes.
    const unsubscribeAuth = subscribeToAuth(
      (user) => {
        generation += 1;

        const currentGeneration = generation;

        clearProfileListeners();

        if (disposed) return;

        if (!user) {
          setSession({
            ...initialSession,
            loading: false,
          });

          return;
        }

        setSession({
          ...initialSession,
          user,
          loading: true,
        });

        function isCurrentSession() {
          return (
            !disposed &&
            generation === currentGeneration
          );
        }

        const profileRef = doc(db, "users", user.uid);

        // Load the authenticated user's profile.
        unsubscribeProfile = onSnapshot(
          profileRef,

          (profileSnapshot) => {
            if (!isCurrentSession()) return;

            clearWorkspaceListeners();

            const currentWorkspaceGeneration =
              workspaceGeneration;

            function isCurrentWorkspace() {
              return (
                isCurrentSession() &&
                workspaceGeneration ===
                  currentWorkspaceGeneration
              );
            }

            if (!profileSnapshot.exists()) {
              handleSessionError(
                user,
                "Your account profile could not be found. Contact support."
              );

              return;
            }

            const profile = {
              ...profileSnapshot.data(),
              id: profileSnapshot.id,
            };

            if (profile.status !== "active") {
              handleSessionError(
                user,
                "Your account is inactive. Contact your business owner or support."
              );

              return;
            }

            const businessId = profile.businessId;

            if (
              typeof businessId !== "string" ||
              !businessId.trim()
            ) {
              handleSessionError(
                user,
                "No business workspace is assigned to your account."
              );

              return;
            }

            setSession({
              ...initialSession,
              user,
              profile,
              loading: true,
            });

            const membershipRef = doc(
              db,
              "businesses",
              businessId,
              "members",
              user.uid
            );

            // Business membership determines the user's role.
            unsubscribeMembership = onSnapshot(
              membershipRef,

              (membershipSnapshot) => {
                if (!isCurrentWorkspace()) return;

                clearBusinessListener();

                const currentBusinessGeneration =
                  businessGeneration;

                function isCurrentBusiness() {
                  return (
                    isCurrentWorkspace() &&
                    businessGeneration ===
                      currentBusinessGeneration
                  );
                }

                if (!membershipSnapshot.exists()) {
                  handleSessionError(
                    user,
                    "You do not have access to this business."
                  );

                  return;
                }

                const membership = {
                  ...membershipSnapshot.data(),
                  id: membershipSnapshot.id,
                };

                if (membership.status !== "active") {
                  handleSessionError(
                    user,
                    "Your access to this business has been disabled."
                  );

                  return;
                }

                // Only recognized business roles can access
                // the client-facing workspace.
                if (!isBusinessRole(membership.role)) {
                  handleSessionError(
                    user,
                    "Your account has an invalid business role."
                  );

                  return;
                }

                const mustChangePassword =
                  profile.mustChangePassword === true ||
                  membership.mustChangePassword === true;

                // Prevent workspace access until mandatory
                // password setup has been completed.
                if (mustChangePassword) {
                  setSession({
                    user,
                    profile,
                    membership,
                    business: null,
                    loading: false,
                    error: null,
                  });

                  return;
                }

                setSession({
                  user,
                  profile,
                  membership,
                  business: null,
                  loading: true,
                  error: null,
                });

                const businessRef = doc(
                  db,
                  "businesses",
                  businessId
                );

                // Load the business workspace.
                unsubscribeBusiness = onSnapshot(
                  businessRef,

                  (businessSnapshot) => {
                    if (!isCurrentBusiness()) return;

                    if (!businessSnapshot.exists()) {
                      handleSessionError(
                        user,
                        "Your business workspace could not be found."
                      );

                      return;
                    }

                    const business = {
                      ...businessSnapshot.data(),
                      id: businessSnapshot.id,
                    };

                    if (business.status !== "active") {
                      handleSessionError(
                        user,
                        "This business workspace is currently inactive."
                      );

                      return;
                    }

                    setSession({
                      user,
                      profile,
                      membership,
                      business,
                      loading: false,
                      error: null,
                    });
                  },

                  () => {
                    if (!isCurrentBusiness()) return;

                    handleSessionError(
                      user,
                      "Unable to load your business workspace."
                    );
                  }
                );
              },

              () => {
                if (!isCurrentWorkspace()) return;

                clearBusinessListener();

                handleSessionError(
                  user,
                  "Unable to verify your business access."
                );
              }
            );
          },

          () => {
            if (!isCurrentSession()) return;

            clearWorkspaceListeners();

            handleSessionError(
              user,
              "Unable to load your account profile."
            );
          }
        );
      },

      (error) => {
        if (disposed) return;

        generation += 1;

        clearProfileListeners();

        handleSessionError(
          null,
          getAuthErrorMessage(error)
        );
      }
    );

    // Clean up subscriptions when the provider unmounts.
    return () => {
      disposed = true;
      generation += 1;

      unsubscribeAuth?.();
      clearProfileListeners();
    };
  }, []);

  // Derive workspace access and permissions from membership.
  const value = useMemo(() => {
    const {
      user,
      profile,
      membership,
      business,
      loading,
      error,
    } = session;

    const role = membership?.role ?? null;

    const mustChangePassword =
      profile?.mustChangePassword === true ||
      membership?.mustChangePassword === true;

    const isAuthenticated = Boolean(user);

    const hasWorkspaceAccess = Boolean(
      user &&
      profile &&
      membership &&
      business &&
      profile.status === "active" &&
      membership.status === "active" &&
      business.status === "active" &&
      isBusinessRole(role) &&
      !mustChangePassword &&
      !loading &&
      !error
    );

    // Permissions come from the centralized configuration.
    const permissions = Object.freeze(
      hasWorkspaceAccess
        ? getRolePermissions(role)
        : []
    );

    function hasPermission(permission) {
      return (
        hasWorkspaceAccess &&
        permissions.includes(permission)
      );
    }

    function hasAllPermissions(required = []) {
      return (
        hasWorkspaceAccess &&
        required.every((permission) =>
          permissions.includes(permission)
        )
      );
    }

    function hasAnyPermission(required = []) {
      return (
        hasWorkspaceAccess &&
        required.some((permission) =>
          permissions.includes(permission)
        )
      );
    }

    return {
      // Account information
      user,
      profile,
      membership,
      business,

      userId: user?.uid ?? null,
      businessId: business?.id ?? null,

      // Role information
      role,
      roleLabel: role ? getRoleLabel(role) : null,

      isOwner:
        hasWorkspaceAccess && role === ROLES.OWNER,

      isManager:
        hasWorkspaceAccess && role === ROLES.MANAGER,

      isAttendant:
        hasWorkspaceAccess && role === ROLES.ATTENDANT,

      isStaff:
        hasWorkspaceAccess &&
        [ROLES.MANAGER, ROLES.ATTENDANT].includes(role),

      // Permission helpers
      permissions,
      hasPermission,
      hasAllPermissions,
      hasAnyPermission,

      // Session information
      loading,
      error,
      isAuthenticated,
      hasWorkspaceAccess,
      mustChangePassword,

      // Authentication actions
      login,
      logout,
      registerOwner,
      changePassword,
    };
  }, [session]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Access authentication, membership and permissions.
function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used within an AuthProvider."
    );
  }

  return context;
}

export { AuthProvider, useAuth };