# 나랏말싸미

> 나라의 말이 중국과 달라
> 문자와 서로 통하지 아니하므로
> 이런 까닭으로 어리석은 백성이 이르고자 할 바가 있어도
> 마침내 제 뜻을 능히 펴지 못할 자가 많다.
> 내가 이를 위하여 가엽게 여겨
> 새로 스물여덟 글자를 만드니
> 사람마다 하여금 쉽게 익혀 날마다 씀에 편안케 하고자 할 따름이다.

**훈민정음 한글 타자 연습 · 나랏말싸미**

- 사이트: <https://훈민정음.kro.kr/> · <https://xn--lg3by0shrak48b.kro.kr/>
- 로그인·설치 없이 웹 브라우저에서 바로 쓰는 무료 한글·영어 타자 연습 사이트
- 훈민정음 언해본 서문, 한국 시·소설, 애국가, 영어 시 등 18편의 지문을 한 줄씩 따라 치며 분당 타수와 정확도를 확인

## 주요 파일

| 경로 | 설명 |
| --- | --- |
| `index.html` | 타자 연습 화면, 사이트 소개와 FAQ, `WebSite`·`WebApplication`·`FAQPage` 구조화 데이터 |
| `about.html` | 연습 안내와 FAQ (`AboutPage`·`BreadcrumbList`·`FAQPage`) |
| `brand.html` | 브랜드 가이드 |
| `script.js`, `typing-core.mjs`, `settings.mjs`, `typing-guide.mjs`, `practice-history.mjs` | 연습·채점·설정·가이드 로직 |
| `practice-works.mjs`, `korean-literature.mjs` | 수록 지문 목록 |
| `scripts/build-search-pages.mjs` | 작품 소개 페이지(`/works/<slug>/`)와 사이트맵 생성 |
| `llms.txt`, `llms-full.txt` | AI 검색·생성 엔진용 사이트 요약·전체 안내 |
| `robots.txt`, `sitemap.xml` | 크롤러 안내와 사이트맵 |
| `.github/workflows/deploy.yml` | 테스트 후 GitHub Pages로 배포 |

## 개발과 검증

Node.js 22 이상이 필요합니다.

```bash
node --test
mkdir -p _site && node scripts/build-search-pages.mjs _site
```

`main` 브랜치에 푸시하면 GitHub Actions가 `node --test`로 테스트를 돌린 뒤 정적 파일을 모아 `_site`를 GitHub Pages에 배포합니다.
`tests/seo.test.mjs`는 검색 인증 메타태그, 구조화 데이터와 화면의 FAQ 일치, `llms.txt`, 작품별 페이지와 사이트맵을 검증합니다.

## 라이선스

- 소스 코드: MIT License (`LICENSE`)
- 궁서 글꼴 파일(`Gungsuh-Regular.woff2`): SIL Open Font License 1.1 (`Gungsuh-OFL.txt`)
