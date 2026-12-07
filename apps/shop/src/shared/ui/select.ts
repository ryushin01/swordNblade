/**
 * 셀렉트(<select>) 공통 클래스입니다. 컴포넌트로 감싸지 않고 클래스 문자열만 공유해 네이티브 <select>를 그대로 씁니다.
 * 기본 화살표를 끄고 globals.css의 화살표(.select-field)를 쓰며,
 * 보이는 꺾쇠와 오른쪽 테두리 사이(0.75rem)를 왼쪽 글자 여백(pl-3)과 같게 맞춥니다.
 * 오른쪽 안쪽 여백(pr-8)은 꺾쇠 자리(0.75rem + 0.6rem)에 글자와의 틈을 더한 값입니다.
 * h-11은 44px로, 손가락으로 누르기 좋은 최소 크기입니다.
 */
export const selectClassName = 'select-field h-11 rounded-sm border border-input bg-wall-raised pl-3 pr-8';
