// 검 이야기의 자료입니다. 서버 컴포넌트에서만 읽어, 글이 브라우저 묶음에 들어가지 않습니다.
// 글은 적어 둔 사료와 백과사전을 견주어 새로 썼고, 사료에 없는 것은 "~라고 합니다", "확인되지 않습니다"로 구분합니다.
import type { Locale } from '@snb/domain';

/** 언어별 글입니다. */
type Text = Record<Locale, string>;

/** record 기록에 남은 일, mixed 기록과 전설이 섞인 일, legend 전설 */
export type TaleKind = 'record' | 'mixed' | 'legend';

export interface Tale {
  slug: string;
  kind: TaleKind;
  /** 이야기에 나오는 도검의 주소 이름. 첫째가 대표 그림입니다. */
  swords: string[];
  when: Text;
  where: Text;
  title: Text;
  lead: Text;
  body: Text[];
  sources: Text[];
}

/** 시대순입니다. */
export const TALES: Tale[] = [
  {
    slug: 'jing-ke',
    kind: 'mixed',
    swords: ['bishou', 'han-jian'],
    when: { ko: '기원전 227년', en: '227 BC' },
    where: { ko: '진나라 함양', en: 'Xianyang, Qin' },
    title: { ko: '지도 끝에서 나온 비수', en: 'The dagger at the end of the map' },
    lead: {
      ko: '자객 형가의 짧은 비수와 진왕의 너무 긴 칼이 한 기둥을 사이에 두고 맞섰습니다.',
      en: 'A short dagger and a sword too long to draw faced each other around a single pillar.',
    },
    body: [
      {
        ko: '연나라 태자 단은 진나라의 침략을 막으려고 형가를 사신으로 보냅니다. 그가 들고 간 것은 진나라가 탐내던 장수의 목과 땅의 지도였고, 두루마리 지도 끝에는 독을 바른 비수가 말려 있었습니다.',
        en: 'Crown Prince Dan of Yan sent Jing Ke as an envoy to stop the Qin conquest. He carried the head of a general Qin wanted and a map of ceded land; a poisoned dagger was rolled into the end of the scroll.',
      },
      {
        ko: '지도가 다 펼쳐지고 비수가 드러나자 형가는 왕의 소매를 잡고 찔렀지만 소매만 찢어졌습니다. 진왕은 기둥을 돌며 달아났는데, 차고 있던 칼이 너무 길어 뽑히지 않았습니다.',
        en: 'When the map was fully open and the dagger showed, Jing Ke seized the king by the sleeve and struck, but only the sleeve tore. The king ran around a pillar, unable to draw the long sword at his belt.',
      },
      {
        ko: '의관 하무저가 약주머니를 던져 시간을 벌고, 신하들이 칼을 등에 지라고 외쳤습니다. 왕은 칼을 등 뒤로 돌려서야 뽑아 형가를 베었습니다. 여섯 해 뒤 그는 천하를 통일해 진시황이 됩니다.',
        en: 'The physician Xia Wuju threw his medicine bag to buy time, and courtiers shouted to push the sword onto his back. Only then could the king draw it and cut Jing Ke down. Six years later he unified China as the First Emperor.',
      },
    ],
    sources: [
      {
        ko: '사마천 「사기」 「자객열전」',
        en: 'Sima Qian, Records of the Grand Historian, “Biographies of Assassins”',
      },
    ],
  },
  {
    slug: 'cannae',
    kind: 'record',
    swords: ['falcata', 'gladius'],
    when: { ko: '기원전 216년 8월', en: 'August 216 BC' },
    where: { ko: '이탈리아 칸나이', en: 'Cannae, Italy' },
    title: { ko: '로마가 칼을 바꾸게 한 적', en: 'The enemy that changed Rome’s sword' },
    lead: {
      ko: '한니발의 이베리아 병사들이 쥔 칼은 로마인의 눈에 깊이 남았습니다.',
      en: 'The swords in the hands of Hannibal’s Iberian soldiers left a deep impression on Rome.',
    },
    body: [
      {
        ko: '폴리비오스는 칸나이에서 갈리아 병사와 이베리아 병사가 번갈아 줄을 섰다고 적었습니다. 갈리아의 칼은 베기에만 알맞았지만 이베리아의 칼은 찌르기와 베기에 모두 무서웠다고 합니다.',
        en: 'Polybius wrote that Gauls and Iberians stood in alternating units at Cannae. The Gallic sword was good only for the cut, he said, but the Iberian one was deadly with both edge and point.',
      },
      {
        ko: '가운데가 일부러 밀려나는 사이 양옆이 로마군을 감쌌고, 하루 만에 로마는 역사에 남을 패배를 겪었습니다.',
        en: 'As the center gave way on purpose, the wings closed around the Roman army, and in a single day Rome suffered one of the worst defeats in its history.',
      },
      {
        ko: '로마인은 이베리아 반도의 곧은 칼을 본떠 만든 칼을 "글라디우스 히스파니엔시스", 곧 히스파니아의 칼이라고 불렀습니다. 휜 팔카타와는 다른 갈래지만, 둘 다 같은 땅의 대장장이들에게서 나왔습니다.',
        en: 'The Romans called the straight sword they copied from Iberia gladius hispaniensis, “the sword of Hispania”. It is a different line from the curved falcata, but both came from smiths of the same land.',
      },
    ],
    sources: [{ ko: '폴리비오스 「역사」 3권·6권', en: 'Polybius, Histories, books 3 and 6' }],
  },
  {
    slug: 'dacian-falx',
    kind: 'record',
    swords: ['falx', 'gladius'],
    when: { ko: '101~106년', en: 'AD 101–106' },
    where: { ko: '다키아(지금의 루마니아)', en: 'Dacia (modern Romania)' },
    title: { ko: '투구를 고치게 한 낫칼', en: 'The scythe-sword that changed helmets' },
    lead: {
      ko: '안으로 휜 다키아의 칼 앞에서 로마군은 갑옷을 덧대야 했습니다.',
      en: 'Facing the inward-curving Dacian blade, Roman soldiers had to add to their armor.',
    },
    body: [
      {
        ko: '트라야누스 황제는 두 차례 다키아와 싸웠습니다. 다키아 전사들은 안쪽에 날이 선 팔크스를 두 손으로 쥐고 내리쳤고, 이 칼은 방패 위를 넘어 머리와 팔에 닿았습니다.',
        en: 'Emperor Trajan fought two wars against Dacia. Dacian warriors swung the falx, sharpened on its inner curve, in both hands; it could reach over a shield to the head and arms.',
      },
      {
        ko: '이 무렵 로마 투구에는 정수리를 가로지르는 쇠 띠가 덧붙었습니다. 아담클리시의 전승비에는 팔에 마디진 팔가리개를 찬 병사가 새겨져 있습니다.',
        en: 'Around this time iron bars were added across the crown of Roman helmets, and the monument at Adamclisi shows soldiers wearing segmented guards on their sword arms.',
      },
      {
        ko: '싸움이 끝난 뒤 로마는 다키아를 속주로 삼고, 로마에 세운 기둥에 그 전쟁을 나선으로 새겼습니다. 팔크스를 쥔 다키아 사람들도 거기에 남았습니다.',
        en: 'After the war Rome made Dacia a province and carved the campaigns in a spiral on a column in Rome, where Dacians with curved blades can still be seen.',
      },
    ],
    sources: [
      {
        ko: '트라야누스 기둥과 아담클리시 전승비의 부조',
        en: 'Reliefs on Trajan’s Column and the Tropaeum Traiani at Adamclisi',
      },
      { ko: '카시우스 디오 「로마사」 68권', en: 'Cassius Dio, Roman History, book 68' },
    ],
  },
  {
    slug: 'roncevaux',
    kind: 'mixed',
    swords: ['durendal'],
    when: { ko: '778년 8월', en: 'August 778' },
    where: { ko: '피레네산맥 론세스바예스', en: 'Roncevaux, Pyrenees' },
    title: { ko: '부러지지 않은 칼, 돌아오지 못한 뒷부대', en: 'The sword that would not break' },
    lead: {
      ko: '짧은 기록 한 줄이 삼백 년 뒤 중세에서 가장 이름난 노래가 되었습니다.',
      en: 'One line in a chronicle became, three centuries later, the most famous song of the Middle Ages.',
    },
    body: [
      {
        ko: '히스파니아에서 돌아오던 샤를마뉴의 뒷부대가 산길에서 습격을 받아 모두 죽었습니다. 전기를 쓴 아인하르트는 습격한 이들이 바스크 사람들이라고 적고, 죽은 이들 가운데 브르타뉴 변경의 장관 롤랑의 이름을 남겼습니다.',
        en: 'Charlemagne’s rearguard, returning from Hispania, was ambushed in a mountain pass and killed to the last man. His biographer Einhard says the attackers were Basques and names Roland, lord of the Breton March, among the dead.',
      },
      {
        ko: '11세기 무렵의 「롤랑의 노래」에서는 적이 사라센의 대군으로 바뀝니다. 롤랑은 너무 늦게 뿔나팔을 불고, 성물이 든 칼 뒤랑달을 적에게 넘기지 않으려고 바위에 내려칩니다.',
        en: 'In the Song of Roland, from around the 11th century, the enemy has become a vast Saracen army. Roland sounds his horn too late, then strikes his sword Durendal against a rock so that it will not fall into enemy hands.',
      },
      {
        ko: '칼은 끝내 부러지지 않았고, 롤랑은 칼을 몸 아래에 두고 숨을 거둡니다. 바스크 사람들의 산중 습격은 그렇게 칼 한 자루의 전설로 기억되었습니다.',
        en: 'The sword never breaks, and Roland dies with it beneath his body. That is how a Basque mountain ambush came to be remembered as the legend of a sword.',
      },
    ],
    sources: [
      { ko: '아인하르트 「샤를마뉴의 생애」 9장', en: 'Einhard, Life of Charlemagne, chapter 9' },
      { ko: '「롤랑의 노래」', en: 'The Song of Roland' },
    ],
  },
  {
    slug: 'stirling-bridge',
    kind: 'mixed',
    swords: ['wallace-sword', 'claymore'],
    when: { ko: '1297년 9월 11일', en: '11 September 1297' },
    where: { ko: '스코틀랜드 스털링', en: 'Stirling, Scotland' },
    title: { ko: '두 사람 너비의 다리', en: 'A bridge two riders wide' },
    lead: {
      ko: '좁은 다리가 대군을 갈랐고, 그 뒤로 커다란 칼 한 자루가 이야기를 모았습니다.',
      en: 'A narrow bridge split an army, and one great sword gathered the stories afterward.',
    },
    body: [
      {
        ko: '잉글랜드군은 기병 둘이 겨우 나란히 지나는 다리로 포스강을 건너기 시작했습니다. 윌리엄 월리스와 앤드루 머리는 절반쯤 건너오기를 기다렸다가 다리 끝을 막고 덮쳤습니다.',
        en: 'The English army began to cross the Forth on a bridge barely wide enough for two horsemen. William Wallace and Andrew Moray waited until part of it was over, then seized the bridgehead and attacked.',
      },
      {
        ko: '강 건너의 본대는 돕지 못했고, 건너온 이들은 무너졌습니다. 세금을 거두던 휴 드 크레싱엄도 죽었는데, 월리스가 그의 살가죽으로 칼 띠를 만들었다는 말이 잉글랜드 쪽 연대기에 전합니다.',
        en: 'The rest of the army could not help, and those across were destroyed. The treasurer Hugh de Cressingham died there; an English chronicle claims Wallace had a sword belt made from his skin.',
      },
      {
        ko: '스털링의 기념탑에는 월리스의 것으로 전하는 큰 칼이 있습니다. 1505년에 왕이 "월리스의 칼"을 손보게 한 기록은 남아 있지만, 지금의 칼이 13세기의 것인지는 의심받습니다.',
        en: 'A huge sword said to be his is kept in the Wallace Monument at Stirling. A 1505 account records the king paying to refit “Wallace’s sword”, but whether the present sword dates from the 13th century is doubted.',
      },
    ],
    sources: [
      { ko: '「래너코스트 연대기」', en: 'The Lanercost Chronicle' },
      { ko: '1505년 스코틀랜드 왕실 회계 기록', en: 'Scottish royal accounts, 1505' },
    ],
  },
  {
    slug: 'returned-sword',
    kind: 'legend',
    swords: ['thuan-thien'],
    when: { ko: '1428년 무렵', en: 'around 1428' },
    where: { ko: '베트남 하노이', en: 'Hanoi, Vietnam' },
    title: { ko: '호수에 돌려준 검', en: 'The sword returned to the lake' },
    lead: {
      ko: '나라를 되찾은 왕은 빌린 검을 거북에게 돌려주었습니다.',
      en: 'Having won back his country, the king gave the borrowed sword back to a turtle.',
    },
    body: [
      {
        ko: '명나라가 다스리던 때, 어부 레턴의 그물에 쇳조각이 세 번 걸려 올라왔습니다. 그가 레 러이의 군대에 들어간 뒤, 집에 두었던 쇳조각이 레 러이 앞에서 빛나며 "하늘의 뜻"이라는 글자를 드러냈습니다.',
        en: 'Under Ming rule, the same piece of iron came up three times in the net of a fisherman, Lê Thận. After he joined Lê Lợi’s army, the iron in his house shone before Lê Lợi and showed the words “Will of Heaven”.',
      },
      {
        ko: '뒤에 레 러이가 숲에서 얻은 칼자루가 그 칼날에 꼭 맞았습니다. 1418년에 일어난 그는 열 해를 싸워 1428년 새 왕조를 세웠습니다.',
        en: 'Later a hilt Lê Lợi found in the forest fitted the blade exactly. He had risen in 1418; after ten years of war he founded a new dynasty in 1428.',
      },
      {
        ko: '왕이 호수에 배를 띄우자 황금 거북이 나타나 용왕의 검을 돌려 달라고 했습니다. 거북은 검을 물고 물속으로 사라졌고, 호수는 "검을 돌려준 호수"라는 뜻의 호안끼엠으로 불립니다.',
        en: 'When the king went boating on a lake, a golden turtle surfaced and asked for the Dragon King’s sword. It vanished into the water with the blade, and the lake is still called Hoàn Kiếm, “Lake of the Returned Sword”.',
      },
    ],
    sources: [{ ko: '베트남 민간 전설 「호안끼엠 호수」', en: 'Vietnamese folk legend of Hoàn Kiếm Lake' }],
  },
  {
    slug: 'byeorungeom-1456',
    kind: 'record',
    swords: ['byeorungeom'],
    when: { ko: '1456년 6월', en: 'June 1456' },
    where: { ko: '조선 한양', en: 'Hanyang, Joseon' },
    title: { ko: '서지 못한 별운검', en: 'The guards who never stood' },
    lead: {
      ko: '칼을 찬 두 사람이 임금 곁에 서기만 하면 되는 계획이었습니다.',
      en: 'The plan needed only two men with swords standing beside the king.',
    },
    body: [
      {
        ko: '별운검은 큰 행사 때 칼을 차고 임금 곁에 서는 무관과 그 칼을 함께 이르는 말입니다. 단종을 다시 모시려던 이들은 명나라 사신을 맞는 잔치에서 별운검을 맡은 성승과 유응부가 세조를 치기로 했습니다.',
        en: 'Byeorungeom means both the officers who stood armed beside the king at ceremonies and the swords they wore. Those who hoped to restore King Danjong planned for two such guards, Seong Seung and Yu Eung-bu, to strike King Sejo at a banquet for Ming envoys.',
      },
      {
        ko: '그러나 그날 자리가 좁다는 까닭으로 별운검을 세우지 않기로 하면서 계획이 미뤄졌습니다. 함께하던 김질이 마음을 바꿔 알렸고, 성삼문을 비롯한 이들이 잡혔습니다.',
        en: 'On the day, the guards were dropped because the hall was cramped, and the plot was postponed. One of the conspirators, Kim Jil, changed his mind and informed, and Seong Sam-mun and the others were arrested.',
      },
      {
        ko: '이때 죽은 여섯 신하를 뒷사람들은 사육신이라 부릅니다. 칼은 뽑히지 않았지만, 서지 못한 칼의 이야기는 오래 남았습니다.',
        en: 'Six of those who died are remembered as the Six Martyred Ministers. No sword was drawn, yet the story of the swords that never stood has lasted.',
      },
    ],
    sources: [
      { ko: '「세조실록」 2년 6월', en: 'Veritable Records of King Sejo, 6th month of year 2' },
      { ko: '남효온 「추강집」 「육신전」', en: 'Nam Hyo-on, “Biographies of the Six Ministers”' },
    ],
  },
  {
    slug: 'mactan',
    kind: 'mixed',
    swords: ['kampilan'],
    when: { ko: '1521년 4월 27일', en: '27 April 1521' },
    where: { ko: '필리핀 막탄섬', en: 'Mactan, Philippines' },
    title: { ko: '얕은 바다에서 멈춘 세계 일주', en: 'The voyage stopped in the shallows' },
    lead: {
      ko: '마젤란을 멈춰 세운 칼은 기록에 이름 없이 남았습니다.',
      en: 'The sword that stopped Magellan is described in the record, but not named.',
    },
    body: [
      {
        ko: '마젤란은 세부의 왕을 돕겠다며 막탄의 우두머리 라푸라푸를 치러 나섰습니다. 물이 얕아 배가 다가가지 못했고, 병사들은 허벅지까지 오는 물을 걸어 들어가야 했습니다.',
        en: 'Magellan set out against Lapulapu, a chief of Mactan, to help the ruler of Cebu. The water was too shallow for the boats, so his men waded in thigh-deep.',
      },
      {
        ko: '함께 있던 피가페타는 싸움 끝에 한 사람이 "시미터를 닮았지만 더 큰 칼"로 마젤란의 왼다리를 베었고, 그가 물에 엎어지자 모두 달려들었다고 적었습니다.',
        en: 'Pigafetta, who was there, wrote that near the end one man cut Magellan’s left leg with “a large cutlass, which resembles a scimitar, only larger”, and when he fell face down in the water they all rushed him.',
      },
      {
        ko: '그 칼이 캄필란이었으리라 보는 이가 많지만 기록은 이름을 말하지 않습니다. 남은 일행은 이듬해 엘카노의 지휘로 처음 세계를 한 바퀴 돌아 돌아왔습니다.',
        en: 'Many believe it was a kampilan, but the record does not say. The survivors, led by Elcano, completed the first voyage around the world the following year.',
      },
    ],
    sources: [
      { ko: '안토니오 피가페타 「최초의 세계 일주 항해」', en: 'Antonio Pigafetta, The First Voyage Around the World' },
    ],
  },
  {
    slug: 'honjo-masamune',
    kind: 'mixed',
    swords: ['honjo-masamune'],
    when: { ko: '16세기 ~ 1945년', en: '16th century – 1945' },
    where: { ko: '일본', en: 'Japan' },
    title: { ko: '사라진 국보', en: 'The national treasure that vanished' },
    lead: {
      ko: '투구를 가른 칼은 전쟁이 끝난 겨울 경찰서에서 마지막으로 보였습니다.',
      en: 'The blade that split a helmet was last seen at a police station in the winter after the war.',
    },
    body: [
      {
        ko: '우에스기 가문의 무장 혼조 시게나가는 싸움터에서 이 칼에 투구가 갈라지고도 살아남아 상대를 이기고 칼을 차지했다고 합니다. 그 싸움의 해는 글마다 1561년과 1588년으로 다르게 전합니다. 대장장이 마사무네의 작품으로 꼽히는 이 칼은 그의 이름을 얻었습니다.',
        en: 'Honjō Shigenaga, a general of the Uesugi, is said to have survived this blade splitting his helmet, beaten its owner and taken the sword. Accounts differ on the year, giving 1561 or 1588. Attributed to the smith Masamune, it has carried his name ever since.',
      },
      {
        ko: '칼은 도요토미 가문을 거쳐 도쿠가와 쇼군 가문의 보물로 이어졌고, 1939년 당시 법에 따라 일본의 국보가 되었습니다.',
        en: 'It passed through the Toyotomi to become an heirloom of the Tokugawa shoguns, and was named a National Treasure in 1939 under the law of the time.',
      },
      {
        ko: '1945년 겨울, 무기를 내놓으라는 점령군의 명령에 따라 도쿠가와 이에마사는 칼들을 도쿄 메지로의 경찰서에 맡겼습니다. 그 뒤 미군에게 넘어갔다고 하나, 받아 간 사람도 칼의 행방도 확인되지 않습니다.',
        en: 'In the winter of 1945, ordered to surrender weapons, Tokugawa Iemasa handed his swords to a police station in Mejiro, Tokyo. They are said to have gone on to an American serviceman, but neither he nor the sword has ever been traced.',
      },
    ],
    sources: [
      { ko: '「교호 명물장」', en: 'Kyōhō Meibutsuchō (catalogue of famous swords)' },
      { ko: '일본 국보 지정 기록(1939)', en: 'Japanese National Treasure designation, 1939' },
    ],
  },
  {
    slug: 'ssangsudo-joseon',
    kind: 'record',
    swords: ['ssangsudo', 'miaodao'],
    when: { ko: '1593 ~ 1790년', en: '1593–1790' },
    where: { ko: '조선', en: 'Joseon Korea' },
    title: { ko: '적의 칼에서 배운 검법', en: 'A sword art learned from the enemy' },
    lead: {
      ko: '왜구의 긴 칼을 막으려던 기술이 바다를 건너 조선의 무예서에 남았습니다.',
      en: 'A way of meeting the long swords of raiders crossed the sea and ended up in a Korean manual.',
    },
    body: [
      {
        ko: '명나라 장수 척계광은 바닷가를 노략질하던 왜구의 긴 칼에 맞서려고, 그 칼 쓰는 법을 익혀 병사들에게 가르쳤습니다.',
        en: 'The Ming general Qi Jiguang studied the long swords of the coastal raiders he fought and taught his own soldiers to use them.',
      },
      {
        ko: '임진왜란 때 명나라 군대가 평양성을 되찾는 것을 본 조선은 훈련도감을 세우고 그 무예를 받아들였습니다. 1598년 한교가 펴낸 「무예제보」에 장도가 실렸습니다.',
        en: 'After seeing Ming troops retake Pyongyang in the Imjin War, Joseon set up a new training command and adopted their methods. The long sword appears in Han Gyo’s Muyejebo of 1598.',
      },
      {
        ko: '정조 때인 1790년 「무예도보통지」는 이 검법을 쌍수도라는 이름으로 싣고, 동작을 하나하나 그림으로 남겼습니다. 적의 칼에서 시작한 기술이 이백 년 뒤 조선의 무예가 되어 있었습니다.',
        en: 'In 1790, under King Jeongjo, the Muyedobotongji recorded it as ssangsudo with each movement drawn. Two hundred years on, a technique that began with the enemy’s sword had become a Korean martial art.',
      },
    ],
    sources: [
      { ko: '척계광 「기효신서」', en: 'Qi Jiguang, Jixiao Xinshu' },
      { ko: '「무예제보」(1598)', en: 'Muyejebo (1598)' },
      { ko: '「무예도보통지」(1790)', en: 'Muyedobotongji (1790)' },
    ],
  },
  {
    slug: 'culloden',
    kind: 'record',
    swords: ['broadsword', 'dirk'],
    when: { ko: '1746년 4월 16일', en: '16 April 1746' },
    where: { ko: '스코틀랜드 컬로든', en: 'Culloden, Scotland' },
    title: { ko: '한 시간이 채 안 걸린 마지막 돌격', en: 'The last charge, over within the hour' },
    lead: {
      ko: '브로드소드를 든 돌격이 총검과 대포 앞에서 멈춘 날입니다.',
      en: 'The day the broadsword charge stopped in front of bayonets and cannon.',
    },
    body: [
      {
        ko: '스튜어트 왕가를 되찾으려던 재커바이트 군대는 굶주리고 지쳐 있었습니다. 전날 밤 기습을 나섰다가 길을 잃고 돌아온 병사도 많았습니다.',
        en: 'The Jacobite army fighting to restore the Stuarts was hungry and exhausted; many had spent the night on a failed march to surprise the enemy camp.',
      },
      {
        ko: '고지대 사람들은 질척한 벌판을 가로질러 브로드소드와 방패로 돌격했습니다. 일부는 정부군의 줄까지 닿았지만, 가까이에서 쏟아진 총탄과 총검이 그들을 막았습니다.',
        en: 'Highlanders charged across boggy moorland with broadsword and targe. Some reached the government line, but close-range volleys and bayonets held them.',
      },
      {
        ko: '싸움은 한 시간이 못 되어 끝났습니다. 영국 땅에서 벌어진 마지막 큰 회전이었고, 그 뒤 고지대에서는 무기와 전통 옷이 법으로 금지되었습니다.',
        en: 'It was over in less than an hour: the last pitched battle fought on British soil. Afterward, laws banned weapons and Highland dress in the region.',
      },
    ],
    sources: [
      { ko: '영국 1746년 금지법(Act of Proscription)', en: 'Act of Proscription, 1746' },
      {
        ko: '내셔널 트러스트 포 스코틀랜드, 컬로든 전장 안내',
        en: 'National Trust for Scotland, Culloden Battlefield',
      },
    ],
  },
  {
    slug: 'sandbar-fight',
    kind: 'record',
    swords: ['bowie-knife'],
    when: { ko: '1827년 9월 19일', en: '19 September 1827' },
    where: { ko: '미시시피강 모래톱', en: 'A sandbar on the Mississippi' },
    title: { ko: '결투는 악수로 끝났지만', en: 'The duel ended in a handshake' },
    lead: {
      ko: '정작 결투한 두 사람은 멀쩡했고, 구경꾼들의 싸움이 칼 하나를 유명하게 했습니다.',
      en: 'The duelists walked away unhurt; it was the onlookers’ brawl that made a knife famous.',
    },
    body: [
      {
        ko: '내처즈 가까운 모래톱에서 새뮤얼 웰스와 토머스 매덕스가 두 번씩 총을 쏘았지만 아무도 맞지 않았고, 둘은 악수를 나눴습니다.',
        en: 'On a sandbar near Natchez, Samuel Wells and Thomas Maddox each fired twice, missed, and shook hands.',
      },
      {
        ko: '그러나 따라온 이들 사이에 묵은 원한이 터졌습니다. 짐 보위는 총에 맞고 칼에 찔려 쓰러진 채로도 큰 칼을 휘둘러 달려든 노리스 라이트를 죽였습니다.',
        en: 'Then old grudges broke out among the men who had come with them. Jim Bowie, shot and stabbed and on the ground, still killed Norris Wright with a large knife as he closed in.',
      },
      {
        ko: '신문이 이 싸움을 실어 나르자 너도나도 "보위의 칼"을 찾았습니다. 정작 그날의 칼이 어떻게 생겼는지는 확실히 알 수 없습니다.',
        en: 'Newspapers spread the story and everyone wanted “a knife like Bowie’s”. What that day’s knife actually looked like is not known for certain.',
      },
    ],
    sources: [
      { ko: '당시 미국 신문의 모래톱 싸움 기사(1827)', en: 'American newspaper reports of the Sandbar Fight, 1827' },
    ],
  },
  {
    slug: 'machete-charge',
    kind: 'record',
    swords: ['machete'],
    when: { ko: '1868년 가을', en: 'Autumn 1868' },
    where: { ko: '쿠바 바이레', en: 'Baire, Cuba' },
    title: { ko: '사탕수수밭의 연장', en: 'A tool from the cane fields' },
    lead: {
      ko: '총이 모자랐던 독립군은 늘 쓰던 연장을 들고 일어섰습니다.',
      en: 'Short of guns, the rebels rose with the tool they used every day.',
    },
    body: [
      {
        ko: '1868년 10월 10일 쿠바 동부에서 첫 독립 전쟁이 시작되었습니다. 사람들 손에는 총보다 사탕수수를 베던 마체테가 많았습니다.',
        en: 'Cuba’s first war of independence began in the east on 10 October 1868. Far more of its people held cane-cutting machetes than guns.',
      },
      {
        ko: '도미니카 출신의 막시모 고메스는 바이레 가까운 길목에 사람들을 숨겼다가, 지나가는 스페인군에게 마체테를 들고 한꺼번에 뛰어들게 했습니다.',
        en: 'Máximo Gómez, from Santo Domingo, hid his men beside a road near Baire and had them leap together on a passing Spanish column, machetes in hand.',
      },
      {
        ko: '가까이 붙으면 총을 다시 장전할 틈이 없었습니다. 이 "마체테 돌격"은 이어진 전쟁 내내 독립군의 싸움 방식이자 상징이 되었습니다.',
        en: 'At close quarters there was no time to reload. The “machete charge” became both the tactic and the symbol of the independence army through the wars that followed.',
      },
    ],
    sources: [{ ko: '막시모 고메스 「전쟁 일지」', en: 'Máximo Gómez, Diario de campaña' }],
  },
];

/** 이 도검이 나오는 이야기입니다. 없으면 undefined입니다. 대표로 나오는 이야기를 먼저 고릅니다. */
export const taleOf = (swordSlug: string): Tale | undefined =>
  TALES.find((tale) => tale.swords[0] === swordSlug) ?? TALES.find((tale) => tale.swords.includes(swordSlug));
