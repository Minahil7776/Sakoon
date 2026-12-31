const ROLE_HOME = {
  admin: "/admin",
  psychologist: "/psychologist",
  client: "/dashboard",
};

export function homeForRole(role) {
  return Object.hasOwn(ROLE_HOME, role) ? ROLE_HOME[role] : "/dashboard";
}
