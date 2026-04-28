export const errorMessages: Record<string, string> = {
  UNAUTHORIZED: "로그인이 필요해요",
  FORBIDDEN: "이 작업을 할 권한이 없어요",
  NOT_FOUND: "찾을 수 없어요",
  INVALID_INPUT: "입력값을 확인해주세요",
  WORKSPACE_NOT_FOUND: "워크스페이스를 찾을 수 없어요",
  GOOGLE_SYNC_FAILED: "Google 동기화에 실패했어요. 잠시 후 자동 재시도됩니다.",
  CREATE_FAILED: "새 항목을 만들지 못했어요",
  UPDATE_FAILED: "변경사항을 저장하지 못했어요",
  SLUG_TAKEN: "이미 사용 중인 워크스페이스 주소예요",
  ALREADY_MEMBER: "이미 멤버예요",
  OWNER_CANNOT_LEAVE: "소유자는 워크스페이스를 나갈 수 없어요",
};

export function getErrorMessage(error: string): string {
  return errorMessages[error] ?? "문제가 발생했어요";
}
