const REQUIRED_CLEANUP_PERMISSIONS = ["instagram_basic", "instagram_manage_contents"];

function normalizePermissionStatus(rows, name) {
  const permission = rows.find((item) => item && item.permission === name);
  if (permission?.status === "granted") return "granted";
  if (permission?.status === "declined") return "declined";
  return "missing";
}

export function inspectInstagramCleanupPermissions(rows) {
  const permissions = Array.isArray(rows) ? rows : [];
  const instagramBasic = normalizePermissionStatus(permissions, "instagram_basic");
  const instagramManageContents = normalizePermissionStatus(permissions, "instagram_manage_contents");
  return {
    instagramBasic,
    instagramManageContents,
    permissionReady: REQUIRED_CLEANUP_PERMISSIONS.every((name) =>
      (name === "instagram_basic" ? instagramBasic : instagramManageContents) === "granted"
    )
  };
}
