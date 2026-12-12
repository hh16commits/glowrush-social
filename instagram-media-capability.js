export function inspectInstagramMediaDeletionCapability() {
  return {
    feature: "instagram_media_deletion",
    supported: false,
    deleteEnabled: false,
    reason: "not_supported_by_instagram_graph_api"
  };
}
