// [...rest]는 "나머지 모든 주소"를 받는 자리입니다. 정해진 화면이 없는 주소를 여기서 받아 404로 보냅니다.
// `A as B`로 이름을 바꿔 내보내, Next.js가 기대하는 이름(default·generateMetadata·generateStaticParams)에 맞춥니다.
export {
  CatchAllPage as default,
  generateNotFoundMetadata as generateMetadata,
  generateCatchAllStaticParams as generateStaticParams,
} from '@/_pages/not-found';
