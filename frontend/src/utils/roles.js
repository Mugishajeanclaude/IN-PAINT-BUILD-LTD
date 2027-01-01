export const roleLabels = {
  admin: "Administrator",
  technician: "Technician",
  customer: "Customer",
};

export function dashboardPath(role) {
  if (role === "admin") return "/admin";
  if (role === "technician") return "/technician";
  return "/customer";
}
