/**
 * Commitlint 설정 — Conventional Commits 규칙을 강제한다.
 * 형식: <type>(<scope>): <subject>
 * 예) feat(tokens): add spacing scale tokens
 *     fix(react): correct button hover color
 *     chore: update turbo to v2.1
 *
 * 참고: AGENTS.md > Code Quality Gate > Conventional commits
 */
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * 워크스페이스 패키지·앱 폴더 이름을 스코프로 쓴다 (예: website, sketch-core).
 * 패키지나 앱이 늘어도 목록을 손으로 고칠 필요가 없다.
 * - package.json이 없는 폴더(브랜치를 바꾼 뒤 남은 dist/ 등)는 빼서,
 *   어느 체크아웃에서든 같은 결과를 낸다.
 * - sparse checkout처럼 packages/나 apps/가 없으면 빈 목록으로 본다.
 */
export function workspaceScopes(root) {
  return ['packages', 'apps'].flatMap((dir) => {
    let entries;
    try {
      entries = readdirSync(join(root, dir), { withFileTypes: true });
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
    return entries
      .filter((entry) => entry.isDirectory())
      .filter((entry) => existsSync(join(root, dir, entry.name, 'package.json')))
      .map((entry) => entry.name);
  });
}

export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // 허용 type 목록 (Conventional Commits 표준)
    'type-enum': [
      2,
      'always',
      [
        'feat', // 새 기능
        'fix', // 버그 수정
        'docs', // 문서
        'style', // 포맷팅 (코드 동작 변화 없음)
        'refactor', // 리팩터링
        'perf', // 성능 개선
        'test', // 테스트 추가/수정
        'build', // 빌드 시스템/의존성
        'ci', // CI 설정
        'chore', // 기타 잡무
        'revert', // 커밋 되돌리기
      ],
    ],
    // 모노레포 패키지 스코프 가이드 (경고 수준 — 다른 스코프도 허용)
    'scope-enum': [
      1,
      'always',
      [
        ...workspaceScopes(dirname(fileURLToPath(import.meta.url))),
        'storybook', // Storybook 앱 3개에 함께 걸친 변경
        'skills', // 루트 skills/ (에이전트 스킬)
        'deps',
        'release',
        'repo',
        'ci',
      ],
    ],
    // 한글 제목을 쓰므로 대소문자 규칙은 비활성화한다.
    'subject-case': [0],
    // 제목 길이 여유 (한글 가독성 고려)
    'header-max-length': [2, 'always', 100],
  },
};
