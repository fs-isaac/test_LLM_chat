# Vue 3 + Netlify Functions LLM Chat

Vue 3 앱과 Netlify Functions를 함께 구성한 배포 테스트 프로젝트입니다. OpenAI API 키는 브라우저 번들에 포함하지 않고 Netlify Function 런타임에서만 읽습니다.

## 로컬 실행

```bash
npm install
npm run dev
```

프론트만 확인할 때는 `npm run dev`를 사용합니다. Netlify Functions까지 로컬에서 함께 확인하려면 Netlify CLI가 설치된 환경에서 다음을 사용하세요.

```bash
npm run netlify:dev
```

## Netlify 배포

1. Netlify에 이 저장소를 연결합니다.
2. Build command는 `npm run build`, Publish directory는 `dist`로 둡니다.
3. Environment variables에 `OPENAI_API_KEY`를 등록합니다.
4. 배포 후 앱의 배포 확인 버튼과 챗봇을 테스트합니다.

`OPEN_AI_API_KEY`라는 기존 변수명을 쓰고 있다면 함수가 함께 지원하지만, 새 설정은 `OPENAI_API_KEY`를 권장합니다.
