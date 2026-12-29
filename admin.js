
const db = window.supabase.createClient(
  VALTORA_SUPABASE_URL,
  VALTORA_SUPABASE_KEY
);

const loginForm = document.getElementById("loginForm");
const loginCard = document.getElementById("loginCard");
const dashboard = document.getElementById("dashboard");
const loginMessage = document.getElementById("loginMessage");
const moduleMessage = document.getElementById("moduleMessage");

let currentProfile = null;
let currentPermissions = [];

const modules = {
  members: {
    permission: "manage_members",
    label: "Members"
  },
  permissions: {
    permission: "manage_permissions",
    label: "Permissions"
  },
  history: {
    permission: "view_audit_logs",
    label: "Access History"
  }
};

function showLogin(message = "") {
  loginCard.hidden = false;
  dashboard.hidden = true;
  loginMessage.textContent = message;
}

function showDashboard() {
  loginCard.hidden = true;
  dashboard.hidden = false;
}

function hasAccess(permission) {
  if (currentProfile?.role === "owner") return true;

  return currentPermissions.includes(permission);
}

async function loadControlCenter(user) {
  const { data: profile, error } = await db
    .from("profiles")
    .select("id, display_name, role, status")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;

  if (!profile) {
    throw new Error("Your VALTORA profile was not found.");
  }

  if (profile.status !== "active") {
    throw new Error("Your account is suspended. Contact the Main Owner.");
  }

  currentProfile = profile;

  const { data: permissions, error: permissionError } = await db
    .from("member_permissions")
    .select("permission")
    .eq("user_id", user.id);

  if (permissionError) throw permissionError;

  currentPermissions = (permissions || []).map(item => item.permission);

  document.getElementById("memberName").textContent =
    profile.display_name || "VALTORA Member";

  document.getElementById("roleLabel").textContent =
    profile.role === "owner"
      ? "◆ MAIN OWNER"
      : profile.role === "admin"
        ? "◆ ADMINISTRATOR"
        : "◆ AUTHORIZED MEMBER";

  document.getElementById("accountStatus").textContent =
    "Account active · Secure session verified";

  document.querySelectorAll("[data-module]").forEach(button => {
    const module = modules[button.dataset.module];
    const card = button.closest(".module");

    if (module && !hasAccess(module.permission)) {
      card.hidden = true;
    } else {
      card.hidden = false;
    }
  });

  showDashboard();
}

loginForm.addEventListener("submit", async event => {
  event.preventDefault();

  const button = document.getElementById("loginButton");
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  button.disabled = true;
  button.textContent = "VERIFYING ACCESS...";
  loginMessage.textContent = "";

  try {
    const { data, error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    await loadControlCenter(data.user);
  } catch (error) {
    await db.auth.signOut();
    showLogin(error.message || "Login failed. Please try again.");
  } finally {
    button.disabled = false;
    button.textContent = "ACCESS CONTROL CENTER →";
  }
});

document.getElementById("logoutButton").addEventListener("click", async () => {
  const { error } = await db.auth.signOut();

  if (error) {
    moduleMessage.textContent = error.message;
    return;
  }

  currentProfile = null;
  currentPermissions = [];
  loginForm.reset();
  showLogin("You have been logged out.");
});

document.querySelectorAll("[data-module]").forEach(button => {
  button.addEventListener("click", () => {
    const module = modules[button.dataset.module];

    if (!module || !hasAccess(module.permission)) {
      moduleMessage.textContent = "You do not have permission to access this module.";
      return;
    }

    moduleMessage.textContent =
      module.label + " module is ready for the next development stage.";
  });
});

async function restoreSession() {
  try {
    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    if (data.session) {
      await loadControlCenter(data.session.user);
    }
  } catch (error) {
    await db.auth.signOut();
    showLogin(error.message || "Please sign in again.");
  }
}

restoreSession();
