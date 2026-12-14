const DELETABLE_MEDIA_TYPES = new Set(["IMAGE", "VIDEO", "CAROUSEL_ALBUM"]);
export function isSupportedInstagramMediaType(mediaType) {
  return DELETABLE_MEDIA_TYPES.has(String(mediaType || "").trim().toUpperCase());
}
export function normalizeInstagramDeleteError(error) {
  const source = error && typeof error === "object" ? error : {};
  const code = Number.isFinite(Number(source.code)) ? Number(source.code) : null;
  const subcode = Number.isFinite(Number(source.subcode)) ? Number(source.subcode) : null;
  if (subcode === 2207073) return { status: 422, error: "instagram_media_type_unsupported", message: "Meta не разрешила удалить этот тип материала. Рекламные публикации и отдельные элементы карусели не поддерживаются. Для карусели удаляется весь альбом." };
  if (code === 10 || code === 200) return { status: 403, error: "instagram_delete_permission_missing", message: "Meta отклонила удаление. Проверьте, что META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN — это Facebook User Access Token, в нём выданы instagram_basic и instagram_manage_contents, а Instagram подключён к Facebook Page. Разрешение instagram_manage_contents не входит в документированный набор scopes для System User Token." };
  if (code === 190) return { status: 503, error: "meta_token_invalid", message: "Meta отклонила токен удаления. Обновите META_INSTAGRAM_DELETE_USER_ACCESS_TOKEN через Facebook Login." };
  return { status: 502, error: "instagram_delete_failed", message: "Meta не подтвердила удаление публикации. Обновите Instagram Grid и проверьте состояние материала в Instagram перед повторной попыткой." };
}
