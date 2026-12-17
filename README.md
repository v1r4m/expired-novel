# 고전서재 — 저작권 만료 소설 이북 리더

Laravel 13으로 만든 웹 이북 리더입니다. 저작권이 만료된 한국 근대소설(김유정, 현진건, 이상, 이효석, 채만식 등) 약 100편을 txt로 담았습니다.

## 실행

```bash
docker compose up -d --build
```

→ http://localhost:11006

컨테이너가 시작될 때마다 DB 마이그레이션을 하고, `books/` 폴더의 txt를 자동으로 가져옵니다.

## 기능

**책장**
- 텍스트 표지: 책마다 색과 디자인(6가지)이 정해져 있음
- 읽은 만큼 진행 막대 표시, 최근 3일 안에 읽은 책은 초록 점, 즐겨찾기한 책은 ★ 배지
- 이어 읽기 카드, 분류(단편·중편·장편) 필터, 최근 읽은 순·제목순 정렬
- 하단 탭: 책장 · 즐겨찾기 · 검색(제목·작가·**본문 문장**) · 작가별

**리더 (보기 방식 4가지)**
| 방식 | 설명 |
|---|---|
| 한 쪽 넘김 | 종이책처럼 한 쪽씩 넘김 |
| 펼침 두 쪽 | 넓은 화면에서 두 쪽 펼침 (좁은 화면에서는 한 쪽으로 전환) |
| 스크롤 | 세로로 쭉 내려 읽기 |
| 세로쓰기 | 오른쪽에서 왼쪽으로 읽는 옛 책 방식 |

- 배경 5종(흰색·종이·민트·회색·검정), 글꼴 5종, 글자 크기·줄 간격·여백, 양쪽 정렬, 첫 줄 들여쓰기, 넘김 효과
- 목차, 진행 막대로 위치 이동, 키보드(←/→, Space)·스와이프·화면 좌우 탭·마우스 휠
- **소리내어 읽기**: 브라우저 음성 합성으로 읽어 주고, 읽는 문단을 표시하며 쪽을 넘김
- 읽던 위치·설정·즐겨찾기는 브라우저(localStorage)에 저장 (로그인 없음)
- 본문 검색 결과를 누르면 해당 장의 그 문장 위치로 이동해 강조 표시
- txt 내려받기, 원문 출처 링크

## 책 추가하기

`books/` 폴더에 UTF-8(또는 CP949) txt 파일을 넣고 컨테이너를 다시 시작하거나 아래를 실행합니다.

```bash
docker compose exec app php artisan books:import          # 추가·갱신
docker compose exec app php artisan books:import --fresh  # 전부 지우고 다시
```

txt 형식 (머리말은 선택, 없으면 파일명이 제목):

```
제목: 운수 좋은 날
저자: 현진건
분류: 단편
연도: 1924
출처: https://...
---

본문...

## 장 제목   ← '## '로 시작하는 줄은 장(챕터) 구분
```

## 책 데이터 다시 받기

`tools/fetch_wikisource.py`는 [한국어 위키문헌](https://ko.wikisource.org)에서 퍼블릭 도메인 소설을 받아 위 형식으로 저장합니다. 서버에 부담을 주지 않도록 요청 사이에 1초씩 쉬며, 중간에 끊겨도 이어받습니다(`books/.fetched`).

```bash
python3 tools/fetch_wikisource.py books
```

## 구조

```
app/Console/Commands/ImportBooks.php   txt → DB 가져오기 (books:import)
app/Support/TxtBookParser.php          머리말·장 구분 파서
app/Http/Controllers/LibraryController.php
resources/views/library/*              책장·즐겨찾기·검색·작가별
resources/views/reader.blade.php       리더
public/js/reader.js                    쪽 나누기·스크롤·세로쓰기·음성 읽기
public/css/{app,reader}.css
docker/entrypoint.sh                   마이그레이션 + 가져오기 후 Apache 실행
```

DB는 SQLite이며 Docker 볼륨(`app-data`)에 저장됩니다.

## Coolify 배포

1. New Resource → GitHub 레포 `v1r4m/expired-novel`, 브랜치 `main`
2. Build Pack: **Dockerfile** (루트 `Dockerfile`), Ports Exposes **`80`**, Domain `https://book.viram.dev`
3. Persistent Storage → Volume, Destination **`/var/www/html/storage/database`** (SQLite + 자동 생성된 APP_KEY)
4. 환경변수는 이미지 기본값으로 충분. 필요하면 `APP_URL=https://book.viram.dev`, `APP_KEY` 고정값 지정

책 데이터(`books/`)는 이미지에 포함되고, 컨테이너 시작 시 자동으로 가져옵니다.
