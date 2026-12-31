# ALEPH T06 카테고리 퀴즈 복습 · API

백엔드는 Cloudflare Workers + D1입니다. 로그인 없이 열리는 공개 모드이며
링크를 아는 사람은 누구나 읽고 쓸 수 있습니다. 접근 제어는 T07에서
붙입니다. 공개돼도 문제없는 내용만 입력하세요. 배포 순서는 DEPLOY.md를
보세요.

## 데이터 모델

| 테이블 | 역할 |
| --- | --- |
| plans | 계획과 처음 계획(initial_*, 트리거로 변조 거부) |
| review_sets | 복습 세트. 카테고리, 문제 ID 목록, 상태 |
| set_progress | 세트 진행 상태. 답안, 막힌 이유, 시작 시각 |
| records | 한 기록. 세트 삭제 후에도 제목과 카테고리 스냅샷 유지, 세트당 활성 기록 1건 유니크 |
| exercise_todos | 운동 할 일 체크 |
| todo_records | 운동 완료 기록. 같은 날 중복 방지 |
| reviews | 개선점과 다음 계획 연결 |
| app_state | 현재 고른 계획과 세트 |

## 엔드포인트

화면은 상태 동기화 경로를 쓰고, 개별 CRUD도 함께 제공합니다.
오류는 `{ "error": "설명" }`과 상태 코드로 돌려줍니다.

| 메서드 | 경로 | 설명 |
| --- | --- | --- |
| GET | `/api/state` | 전체 상태 조회. 계획이 없으면 `{state:null}` |
| PUT | `/api/state` | 전체 상태 저장. 처음 계획이 기존과 다르면 409 |
| GET | `/api/export` | 전체 상태 JSON 파일 다운로드 |
| POST | `/api/import` | 내보낸 JSON으로 복원 |
| GET, POST | `/api/plans` | 계획 목록과 등록. 등록값이 처음 계획으로 고정 |
| PATCH, DELETE | `/api/plans/:id` | 현재 계획 수정과 삭제. initial 키가 오면 400 |
| GET | `/api/sets?q=&status=&sort=` | 세트 검색, 필터, 정렬 |
| PATCH, DELETE | `/api/sets/:id` | 세트 이름 바꾸기와 삭제. 한 기록은 스냅샷으로 유지 |
| POST | `/api/sets/:id/complete` | 세트 완료와 기록 저장. 이미 완료면 409, 기록 중복 없음 |
| GET | `/api/records` | 한 기록 목록 |
| GET | `/api/todos` | 운동 할 일 목록 |
| PATCH | `/api/todos/:id` | 운동 체크. 완료 시 같은 날 한 번만 기록 |
| GET, POST | `/api/reviews` | 개선점 목록과 등록 |

## 카드 대응

| 카드 | 대응 |
| --- | --- |
| 1 계획 등록과 수정 이력 보존 | initial write-once 컬럼과 트리거, 처음 계획 보기 |
| 2 할 일 CRUD와 검색, 필터, 정렬 | 복습 세트와 운동 할 일, 세트 검색과 필터와 정렬 |
| 3 한 기록과 중복 완료 방지 | records 분리, 조건부 완료, 활성 기록 유니크 인덱스, 막힌 이유 |
| 4 회고 집계와 다음 계획 반영 | 카테고리별 정답률, 약한 카테고리, 틀린 문제 근거, 개선점 반영 |
| 5 실제 데이터, 영속화, 내보내기 | D1 저장, 새로고침 유지, JSON 내보내기, 접근 제어 없음 표시 |
