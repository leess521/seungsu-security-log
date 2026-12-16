(function () {
  const STORAGE_KEY_POSTS = "seungsu_security_log_posts_v1";
  const STORAGE_KEY_PROLOGUE = "seungsu_security_log_prologue_v1";

  const DEFAULT_PROLOGUE = {
    intro: "프롤로그에서는 핵심 소개와 근거로 보는 장점 3가지를 한눈에 보고, 아카이빙 탭에서 주차별 기록·퀴즈·성취도를 확인합니다.",
    strengths: [
      {
        title: "1. 피크타임 병목 해소와 명확한 구두 전달 (현장 소통, 위기 대응, 문제 해결)",
        body: "상황: 주문 집중 시 서비스 지연 발생 · 행동: 동선 정비, 피크 전처리량 30% 증량, 서비스 전 미팅 조율 · 결과: 20분 내 서비스 안정 및 현장 업무 부하 완화 · 근거: 10년 주방 경력 및 책임자 실무"
      },
      {
        title: "2. 자체 문제 출제와 보고서화 기반 자기주도 학습 (검증, 기록화)",
        body: "상황: 비전공 보안·네트워크·리눅스 기초 확립 필요 · 행동: 학습 보고서화, 자작 문제 풀이, 오디오 스크립트 반복 복습 · 결과: 1주차 88.4%, 2주차 85.0%, 4~5주차 재풀이 96.7%(누적 196문항 83.7%) · 근거: 주차별 아카이빙 기록"
      },
      {
        title: "3. 반복 훈련을 통한 기본기 축적 (장기 지속력, 디테일)",
        body: "상황: 단기 성과가 어려운 기초 역량 훈련 과정 · 행동: 중학교 트럼펫·주짓수 수련의 반복 루틴을 학습과 운동에 적용 · 결과: 흔들리는 날에도 정해진 학습·기록 단위 유지 · 근거: 장기 수련 경험과 주간 기록 지속"
      }
    ]
  };

  // 1~5주차 복습 전 범위 100문항 풀
  const QUIZ_BANK_100 = [
    { id: 1, week: 1, q: "정보보안 3대 요소(CIA) 중 인가되지 않은 노출을 막는 성질은?", opts: ["기밀성", "무결성", "가용성", "부인방지"], ans: 0, exp: "기밀성은 허가된 대상만 정보에 접근하도록 보장합니다." },
    { id: 2, week: 1, q: "전송·저장 중 데이터 위·변조 없이 정확성을 유지하는 성질은?", opts: ["기밀성", "무결성", "가용성", "식별성"], ans: 1, exp: "무결성은 데이터의 정확성과 완전성을 뜻합니다." },
    { id: 3, week: 1, q: "인가된 사용자가 제때 정보와 시스템에 접근할 수 있게 하는 요소는?", opts: ["기밀성", "무결성", "가용성", "책임추적성"], ans: 2, exp: "가용성은 서비스의 지속적인 접근 가능성을 의미합니다." },
    { id: 4, week: 1, q: "제로 트러스트(Zero Trust) 모델의 기본 원칙은?", opts: ["내부망 무조건 신뢰", "절대 신뢰하지 않고 항상 검증", "방화벽만 있으면 충분", "1회 로그인 영구 권한"], ans: 1, exp: "Zero Trust는 'Never Trust, Always Verify'가 핵심입니다." },
    { id: 5, week: 1, q: "취약한 활동이나 기능을 배제해 위험 원인 자체를 없애는 전략은?", opts: ["위험 회피", "위험 전가", "위험 수용", "위험 완화"], ans: 0, exp: "위험 회피는 위험을 유발하는 요소·행위를 피하거나 중단합니다." },
    { id: 6, week: 1, q: "보험이나 외주 계약 등으로 위험 부담을 타 주체와 나누는 전략은?", opts: ["위험 회피", "위험 전가", "위험 수용", "위험 식별"], ans: 1, exp: "위험 전가는 보험·계약 등을 통해 위험을 이전합니다." },
    { id: 7, week: 1, q: "10진수 25를 2진수로 변환한 값은?", opts: ["11001", "10101", "11101", "10011"], ans: 0, exp: "16 + 8 + 1 = 25 → 11001(2)입니다." },
    { id: 8, week: 1, q: "16진수 2F를 10진수로 변환한 값은?", opts: ["31", "45", "47", "63"], ans: 2, exp: "(2 × 16) + 15 = 47입니다." },
    { id: 9, week: 1, q: "10진수 192를 16진수로 표기한 것은?", opts: ["0xA0", "0xB0", "0xC0", "0xD0"], ans: 2, exp: "192 = 12 × 16 + 0 → 0xC0입니다." },
    { id: 10, week: 1, q: "2진수 10110100을 16진수로 변환한 것은?", opts: ["0xB4", "0xA4", "0xC4", "0x94"], ans: 0, exp: "1011(B) + 0100(4) → 0xB4입니다." },
    { id: 11, week: 1, q: "최소 권한 원칙(Least Privilege)의 주된 목적은?", opts: ["권한 공유", "침해 시 피해 확산 최소화", "로그 축소", "전체 쓰기 허용"], ans: 1, exp: "업무에 꼭 필요한 최소 권한만 부여해 피해를 줄입니다." },
    { id: 12, week: 1, q: "심층 방어(Defense in Depth)의 특징은?", opts: ["단일 장비 의존", "다층 보안 통제 적용", "패치 생략", "경계 방화벽만 사용"], ans: 1, exp: "여러 계층에 보안 통제를 중복 배치해 방어력을 높입니다." },
    { id: 13, week: 1, q: "취약점 진단과 모의해킹의 차이로 알맞은 것은?", opts: ["모두 공격만 수행", "진단은 결함·취약점 탐지, 모의해킹은 공격 시나리오로 영향 검증", "무단 침투 수행", "소스코드만 검토"], ans: 1, exp: "진단은 체계적 점검·탐지, 모의해킹은 실제 공격 시뮬레이션 검증입니다." },
    { id: 14, week: 1, q: "1바이트(Byte)는 몇 비트인가?", opts: ["4비트", "8비트", "16비트", "32비트"], ans: 1, exp: "1바이트는 8비트입니다." },
    { id: 15, week: 1, q: "2진수 00001111과 11110000의 비트 AND 결과는?", opts: ["00000000", "11111111", "00001111", "11110000"], ans: 0, exp: "겹치는 1 비트가 없으므로 00000000입니다." },
    { id: 16, week: 1, q: "2진수 00001111과 10100000의 비트 OR 16진수 값은?", opts: ["0xAF", "0xFF", "0xA0", "0x0F"], ans: 0, exp: "10101111(2) = 0xAF입니다." },
    { id: 17, week: 1, q: "위험(Risk) 평가의 대표 구성 요소 조합은?", opts: ["자산·위협·취약점", "OS·브라우저·모니터", "IP·MAC·포트", "키보드·마우스·선"], ans: 0, exp: "자산 가치, 위협, 취약점 및 영향·가능성으로 평가합니다." },
    { id: 18, week: 1, q: "행위자를 로그 등으로 추적할 수 있게 하는 보안 성질은?", opts: ["책임추적성", "가용성", "압축성", "휘발성"], ans: 0, exp: "누가 어떤 행동을 했는지 추적할 수 있는 성질이 책임추적성입니다." },
    { id: 19, week: 1, q: "10진수 100을 2진수로 변환한 것은?", opts: ["1100100", "1010100", "1110100", "1100010"], ans: 0, exp: "64 + 32 + 4 = 100 → 1100100(2)입니다." },
    { id: 20, week: 1, q: "제로 트러스트에서 정책 결정과 접근 제어를 담당하는 핵심 지점은?", opts: ["PDP(정책 결정)와 PEP(정책 집행)", "허브와 리피터", "모니터", "모뎀"], ans: 0, exp: "접근 요청을 판단하는 PDP와 실제 차단/허용을 수행하는 PEP입니다." },
    { id: 21, week: 2, q: "전송 계층(4계층)의 프로토콜 데이터 단위(PDU)는?", opts: ["프레임", "패킷", "세그먼트", "비트"], ans: 2, exp: "4계층 PDU는 세그먼트(TCP)/데이터그램(UDP)입니다." },
    { id: 22, week: 2, q: "네트워크 계층(3계층)의 주요 주소와 PDU는?", opts: ["MAC·프레임", "IP·패킷", "포트·세그먼트", "도메인·비트"], ans: 1, exp: "3계층은 IP 주소 기반 경로 설정을 하며 PDU는 패킷입니다." },
    { id: 23, week: 2, q: "상위 데이터가 하위 계층으로 내려가며 헤더가 붙는 과정은?", opts: ["캡슐화", "역캡슐화", "프래그멘테이션", "해제"], ans: 0, exp: "각 계층의 제어 정보가 추가되는 과정을 캡슐화라 합니다." },
    { id: 24, week: 2, q: "PC와 스위치 등 서로 다른 장비 연결에 주로 쓰는 케이블은?", opts: ["스트레이트 스루", "크로스오버", "동축", "콘솔만"], ans: 0, exp: "서로 다른 유형의 장비 연결에는 보통 스트레이트 스루를 씁니다." },
    { id: 25, week: 2, q: "IPv4 /26 마스크와 사용 가능 호스트 수는?", opts: ["255.255.255.192 · 62개", "255.255.255.128 · 126개", "255.255.255.224 · 30개", "255.255.255.240 · 14개"], ans: 0, exp: "/26 블록 크기 64에서 네트워크·브로드캐스트 제외 62개입니다." },
    { id: 26, week: 2, q: "192.168.10.70/27이 속한 네트워크 주소는?", opts: ["192.168.10.0", "192.168.10.64", "192.168.10.96", "192.168.10.128"], ans: 1, exp: "/27 블록 크기 32 기준 64~95 대역이므로 .64입니다." },
    { id: 27, week: 2, q: "192.168.10.64/27의 직접 브로드캐스트 주소는?", opts: ["192.168.10.94", "192.168.10.95", "192.168.10.127", "192.168.10.255"], ans: 1, exp: "64~95 블록의 마지막 주소인 192.168.10.95입니다." },
    { id: 28, week: 2, q: "스위치와 라우터의 기본 차이로 알맞은 것은?", opts: ["스위치는 L2 MAC 스위칭, 라우터는 L3 IP 라우팅", "스위치가 인터넷 경로표 생성", "라우터가 MAC 테이블만 사용", "차이 없음"], ans: 0, exp: "스위치는 LAN 내 L2 프레임 전달, 라우터는 네트워크 간 L3 패킷 전달입니다." },
    { id: 29, week: 2, q: "광케이블이 구리선보다 갖는 장점으로 옳은 것은?", opts: ["EMI 면역력과 장거리 전송 유리", "전파 신호 사용", "무조건 저가", "도청 불가"], ans: 0, exp: "빛 신호 기반이므로 전자기 간섭에 강하고 장거리에 유리합니다." },
    { id: 30, week: 2, q: "255.255.255.240의 CIDR 표기는?", opts: ["/26", "/27", "/28", "/29"], ans: 2, exp: "240(11110000)이므로 24 + 4 = /28입니다." },
    { id: 31, week: 2, q: "사설 IPv4 대역(RFC 1918)에 속하지 않는 것은?", opts: ["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "8.8.8.0/24"], ans: 3, exp: "8.8.8.8은 공인 IP이며 나머지가 대표 사설 IP 대역입니다." },
    { id: 32, week: 2, q: "종단 간 신뢰성 있는 전송과 흐름 제어를 담당하는 계층은?", opts: ["물리 계층", "데이터 링크 계층", "전송 계층", "응용 계층"], ans: 2, exp: "전송 계층(4계층)이 종단 간 전달과 흐름/오류 제어를 담당합니다." },
    { id: 33, week: 2, q: "192.168.1.100과 255.255.255.192의 네트워크 주소는?", opts: ["192.168.1.0", "192.168.1.64", "192.168.1.128", "192.168.1.192"], ans: 1, exp: "100 AND 192 = 64이므로 192.168.1.64입니다." },
    { id: 34, week: 2, q: "/30 서브넷의 사용 가능 호스트 IP 수는?", opts: ["1개", "2개", "4개", "6개"], ans: 1, exp: "총 4개 주소 중 네트워크·브로드캐스트 2개를 뺀 2개입니다." },
    { id: 35, week: 2, q: "UTP 케이블에서 선쌍을 꼬는(Twist) 주된 이유는?", opts: ["길이 단축", "EMI 및 크로스토크 감소", "색상 구분", "전압 상승"], ans: 1, exp: "꼬임 구조로 외부 노이즈와 인접 쌍 간섭(크로스토크)을 줄입니다." },
    { id: 36, week: 2, q: "이더넷 MAC 주소는 몇 비트인가?", opts: ["32비트", "48비트", "64비트", "128비트"], ans: 1, exp: "MAC 주소는 48비트(6바이트, 16진수 12자리)입니다." },
    { id: 37, week: 2, q: "192.168.5.129/25 대역의 첫 번째 사용 가능 호스트는?", opts: ["192.168.5.1", "192.168.5.128", "192.168.5.129", "192.168.5.130"], ans: 2, exp: "/25의 128~255 블록에서 네트워크 주소는 .128, 첫 호스트는 .129입니다." },
    { id: 38, week: 2, q: "브로드캐스트 도메인을 논리적으로 분리하는 기술은?", opts: ["VLAN", "ARP", "DNS", "DHCP"], ans: 0, exp: "VLAN은 물리 스위치 포트를 논리 그룹으로 나눠 브로드캐스트 도메인을 분리합니다." },
    { id: 39, week: 2, q: "비트(0, 1) 물리 신호를 전송하는 계층은?", opts: ["1계층 물리 계층", "2계층 데이터 링크", "3계층 네트워크", "5계층 세션"], ans: 0, exp: "1계층은 물리 매체 위 비트 신호 전송을 담당합니다." },
    { id: 40, week: 2, q: "255.255.255.252의 CIDR 표기는?", opts: ["/28", "/29", "/30", "/31"], ans: 2, exp: "252(11111100)이므로 24 + 6 = /30입니다." },
    { id: 41, week: 3, q: "목적지 MAC이 테이블에 없을 때 스위치가 취하는 동작은?", opts: ["드롭", "플러딩", "라우팅", "NAT"], ans: 1, exp: "미등록 유니캐스트는 수신 포트를 뺀 같은 VLAN 포트로 플러딩합니다." },
    { id: 42, week: 3, q: "출발지 MAC과 수신 포트를 테이블에 기록하는 동작은?", opts: ["러닝(Learning)", "에이징", "필터링", "블로킹"], ans: 0, exp: "수신 프레임 출발지 MAC을 학습하는 과정이 Learning입니다." },
    { id: 43, week: 3, q: "802.1Q VLAN 태그의 길이는?", opts: ["2바이트", "4바이트", "8바이트", "16바이트"], ans: 1, exp: "802.1Q 태그는 4바이트입니다." },
    { id: 44, week: 3, q: "802.1Q 트렁크에서 태그 없이 오가는 기본 VLAN은?", opts: ["Native VLAN", "Management VLAN", "Voice VLAN", "Blackhole VLAN"], ans: 0, exp: "기본 Native VLAN(VLAN 1) 프레임은 태그 없이 전송됩니다." },
    { id: 45, week: 3, q: "L2 스위치 루프를 방지하는 프로토콜은?", opts: ["STP", "RIP", "ARP", "TELNET"], ans: 0, exp: "Spanning Tree Protocol(STP)이 중복 링크 루프를 차단합니다." },
    { id: 46, week: 3, q: "STP Root Bridge 선출 1차 기준은?", opts: ["MAC 오름차순", "Bridge ID 최솟값", "포트 번호 최솟값", "대역폭 최댓값"], ans: 1, exp: "Bridge ID가 가장 낮은 스위치가 Root Bridge가 됩니다." },
    { id: 47, week: 3, q: "RSTP(802.1w)가 기존 STP(802.1D)보다 뛰어난 점은?", opts: ["루프 허용", "빠른 토폴로지 수렴 속도", "VLAN 미지원", "IP 자동할당"], ans: 1, exp: "RSTP는 포트 역할과 제안/동의 교환으로 수렴이 훨씬 빠릅니다." },
    { id: 48, week: 3, q: "단말 PC 한 대를 연결하는 스위치 포트 모드는?", opts: ["access 모드", "trunk 모드", "ip routing", "loopback"], ans: 0, exp: "단말 연결 포트는 access 모드로 설정합니다." },
    { id: 49, week: 3, q: "여러 VLAN 트래픽을 스위치 간 링크로 전달하는 모드는?", opts: ["Access", "Trunk", "Passive", "Monitor"], ans: 1, exp: "다수 VLAN 프레임을 태그와 함께 실어 보내는 모드가 Trunk입니다." },
    { id: 50, week: 3, q: "L2 루프 발생 현상으로 볼 수 없는 것은?", opts: ["브로드캐스트 스톰", "MAC 테이블 흔들림", "중복 프레임", "DNS 도메인 만료"], ans: 3, exp: "L2 루프는 브로드캐스트 스톰, 중복 프레임, MAC 불안정을 일으킵니다." },
    { id: 51, week: 3, q: "스위치 기본 Priority 값으로 흔히 쓰이는 기준값은?", opts: ["32768", "0", "1024", "65535"], ans: 0, exp: "기본 브리지 우선순위는 32768입니다." },
    { id: 52, week: 3, q: "장비 초기 CLI 접속에 쓰는 케이블은?", opts: ["Console 케이블", "Crossover", "광케이블", "SFP"], ans: 0, exp: "콘솔 포트를 통해 장비 초기 설정을 진행합니다." },
    { id: 53, week: 3, q: "비루트 스위치에서 Root Bridge로 가는 최저 비용 포트는?", opts: ["Root Port", "Blocked Port", "Disabled Port", "Err-disabled"], ans: 0, exp: "루트 경로 비용이 가장 낮은 포트가 Root Port입니다." },
    { id: 54, week: 3, q: "MAC 주소 테이블 기본 Aging Time은 보통 몇 초인가?", opts: ["10초", "60초", "300초", "3600초"], ans: 2, exp: "일반적인 스위치 MAC 테이블 기본 에이징 타임은 300초입니다." },
    { id: 55, week: 3, q: "서로 다른 VLAN 간 통신을 위해 필요한 장비/기능은?", opts: ["L3 라우터 또는 L3 스위치 라우팅", "더미 허브", "크로스오버 선만", "MAC 해제"], ans: 0, exp: "다른 VLAN/서브넷 간 통신에는 L3 라우팅이 필요합니다." },
    { id: 56, week: 3, q: "프레임 전체를 수신해 FCS 검사 후 전달하는 방식은?", opts: ["Store-and-Forward", "Cut-Through", "Fragment-Free", "Half-Duplex"], ans: 0, exp: "Store-and-Forward는 전체 프레임을 받아 FCS 오류를 확인합니다." },
    { id: 57, week: 3, q: "Cut-Through 스위칭의 장점은?", opts: ["목적지 MAC 확인 즉시 전달해 지연이 짧음", "디스크 저장", "최대 오류 검사", "L3 헤더만 확인"], ans: 0, exp: "목적지 MAC 주소를 읽자마자 전달하므로 지연이 낮습니다." },
    { id: 58, week: 3, q: "STP에서 실제 프레임 전달과 MAC 학습을 하는 상태는?", opts: ["Forwarding", "Blocking", "Listening", "Disabled"], ans: 0, exp: "Forwarding 상태에서만 정상 전달과 MAC 학습이 동작합니다." },
    { id: 59, week: 3, q: "트렁크 양단 Native VLAN 불일치 시 생길 수 있는 문제는?", opts: ["트래픽 섞임 및 연결 경고/보안 문제", "IPv6 비활성화", "MAC 64비트화", "DHCP 삭제"], ans: 0, exp: "Native VLAN이 다르면 비태그 프레임 해석 오류가 날 수 있습니다." },
    { id: 60, week: 3, q: "Cisco IOS 특권 모드 진입 명령어는?", opts: ["enable", "configure terminal", "show ip route", "ping"], ans: 0, exp: "`enable` 입력 시 특권 모드(`#`)로 전환됩니다." },
    { id: 61, week: 4, q: "여러 물리 링크를 하나의 논리 링크로 묶는 기술은?", opts: ["이더채널(EtherChannel)", "ARP 스푸핑", "Telnet", "SNMPv1"], ans: 0, exp: "이더채널은 다중 링크를 단일 논리 링크로 묶어 대역폭과 이중화를 제공합니다." },
    { id: 62, week: 4, q: "IEEE 표준 이더채널 협상 프로토콜은?", opts: ["LACP", "PAgP", "VTP", "CDP"], ans: 0, exp: "LACP는 IEEE 표준, PAgP는 시스코 독점 프로토콜입니다." },
    { id: 63, week: 4, q: "LACP에서 양쪽 모두 능동적으로 협상을 시작하는 조합은?", opts: ["Active - Active", "Passive - Passive", "On - Passive", "Desirable - Off"], ans: 0, exp: "최소 한쪽이 Active여야 LACP 협상이 시작됩니다." },
    { id: 64, week: 4, q: "Port Security 위반 시 패킷을 조용히 폐기하는 모드는?", opts: ["Protect", "Restrict", "Shutdown", "Allow"], ans: 0, exp: "Protect는 위반 프레임을 폐기만 합니다." },
    { id: 65, week: 4, q: "Port Security 위반 시 포트를 err-disabled로 끄는 기본 모드는?", opts: ["Shutdown", "Protect", "Restrict", "Transparent"], ans: 0, exp: "기본 위반 모드는 Shutdown입니다." },
    { id: 66, week: 4, q: "OSPF 백본 영역 번호는?", opts: ["Area 0", "Area 999", "Area 255", "Area 100"], ans: 0, exp: "OSPF는 Area 0이 백본 영역입니다." },
    { id: 67, week: 4, q: "OSPF의 라우팅 프로토콜 분류는?", opts: ["링크 상태(Link-State)", "거리 벡터", "정적 전용", "L2 프로토콜"], ans: 0, exp: "OSPF는 링크 상태(LSA/SPF) 프로토콜입니다." },
    { id: 68, week: 4, q: "EIGRP가 루프 없는 백업 경로를 관리할 때 쓰는 알고리즘·조건은?", opts: ["DUAL과 Feasibility Condition", "STP와 BPDU", "ARP와 RARP", "SMTP와 POP3"], ans: 0, exp: "EIGRP는 DUAL 알고리즘과 Feasible Distance/Reported Distance를 사용합니다." },
    { id: 69, week: 4, q: "OSPF 멀티액세스 세그먼트에서 LSA 트래픽을 줄이기 위해 뽑는 라우터는?", opts: ["DR과 BDR", "Root Bridge", "DHCP Relay", "NAT Pool"], ans: 0, exp: "DR/BDR 선출로 인접성 및 LSA 플러딩을 줄입니다." },
    { id: 70, week: 4, q: "AD(Administrative Distance) 값이 가장 낮은 경로는?", opts: ["직접 연결(Connected, 0)", "RIP(120)", "OSPF(110)", "EIGRP 내부(90)"], ans: 0, exp: "직접 연결 경로의 AD는 0으로 가장 낮습니다." },
    { id: 71, week: 4, q: "172.16.20.0/24를 4개 서브넷으로 나누려면 빌릴 비트는?", opts: ["1비트", "2비트", "3비트", "4비트"], ans: 1, exp: "2^2 = 4개 서브넷이므로 호스트에서 2비트를 빌립니다." },
    { id: 72, week: 4, q: "172.16.20.0/26의 두 번째 서브넷 주소는?", opts: ["172.16.20.0", "172.16.20.64", "172.16.20.128", "172.16.20.192"], ans: 1, exp: "/26 블록 크기 64 기준 두 번째는 .64입니다." },
    { id: 73, week: 4, q: "동적 학습 MAC을 설정에 남기는 Port Security 옵션은?", opts: ["sticky", "aging static", "vlan access", "cdp enable"], ans: 0, exp: "`mac-address sticky`로 학습된 MAC을 설정에 고정합니다." },
    { id: 74, week: 4, q: "OSPF Cost 계산의 기본 기준 지표는?", opts: ["대역폭(Bandwidth)", "홉 수만", "MAC 크기", "TTL"], ans: 0, exp: "OSPF Cost는 대역폭 기반으로 산출됩니다." },
    { id: 75, week: 4, q: "EIGRP 기본 메트릭 계산에 기본 활성화된 K값 요소는?", opts: ["대역폭(Bandwidth)과 지연(Delay)", "신뢰도·부하만", "MTU·TTL만", "IP·포트"], ans: 0, exp: "기본적으로 Bandwidth(K1)와 Delay(K3)가 사용됩니다." },
    { id: 76, week: 4, q: "err-disabled 포트를 수동 복구할 때 쓰는 명령 흐름은?", opts: ["shutdown 후 no shutdown", "reload 후 format", "clear arp", "show vlan brief"], ans: 0, exp: "`shutdown` 후 `no shutdown`으로 포트를 다시 살립니다." },
    { id: 77, week: 4, q: "이더채널 멤버 포트 간 일치 조건이 아닌 것은?", opts: ["속도·Duplex·VLAN/Trunk 일치", "동일 스위치 멤버십", "PC 바탕화면 색", "동일 그룹 번호"], ans: 2, exp: "PC 바탕화면 색은 이더채널 성립과 무관합니다." },
    { id: 78, week: 4, q: "라우터가 최장 일치(Longest Prefix Match)를 따르는 이유는?", opts: ["더 구체적인 경로를 우선 선택하기 위해", "항상 기본경로 우선", "랜덤 분산", "IP 삭제"], ans: 0, exp: "서브넷 마스크가 가장 긴(구체적인) 경로를 선택합니다." },
    { id: 79, week: 4, q: "10.1.4.130/25의 브로드캐스트 주소는?", opts: ["10.1.4.127", "10.1.4.255", "10.1.5.127", "10.1.4.191"], ans: 1, exp: "/25의 128~255 블록 브로드캐스트는 10.1.4.255입니다." },
    { id: 80, week: 4, q: "VLAN 목록과 포트 상태를 확인하는 명령어는?", opts: ["show vlan brief", "show ip nat translations", "show crypto ipsec sa", "debug ip icmp"], ans: 0, exp: "`show vlan brief`로 VLAN과 포트를 확인합니다." },
    { id: 81, week: 5, q: "Standard ACL 번호 범위로 옳은 것은?", opts: ["1~99 및 1300~1999", "100~199 및 2000~2699", "10~20만", "8000~9000"], ans: 0, exp: "Standard ACL은 1~99와 1300~1999 범위입니다." },
    { id: 82, week: 5, q: "Extended ACL 번호 범위로 옳은 것은?", opts: ["100~199 및 2000~2699", "1~99만", "10~50", "500~600"], ans: 0, exp: "Extended ACL은 100~199와 2000~2699 범위입니다." },
    { id: 83, week: 5, q: "출발지 IP만 보는 Standard ACL은 보통 어디에 가깝게 두는가?", opts: ["목적지(Destination) 근처", "콘솔 포트", "루프백만", "전원부"], ans: 0, exp: "목적지 가까이 배치해야 다른 경로 차단을 줄일 수 있습니다." },
    { id: 84, week: 5, q: "IP·프로토콜·포트까지 거르는 Extended ACL은 보통 어디에 두는가?", opts: ["출발지(Source) 근처", "DNS 내부만", "케이블 중간", "모니터"], ans: 0, exp: "출발지 가까이서 불필요한 트래픽을 조기 차단합니다." },
    { id: 85, week: 5, q: "ACL 문장 맨 끝에 암묵적으로 존재하는 기본 규칙은?", opts: ["Implicit Deny All", "Implicit Permit All", "로그 자동 전송", "IP 자동 변경"], ans: 0, exp: "일치 조건이 없으면 모두 거부하는 Implicit Deny가 있습니다." },
    { id: 86, week: 5, q: "와일드카드 마스크에서 '0'과 '1'의 의미는?", opts: ["0=일치 검사, 1=무시", "0=무시, 1=일치 검사", "둘 다 일치", "둘 다 무시"], ans: 0, exp: "와일드카드 마스크는 0 비트를 대조하고 1 비트를 무시합니다." },
    { id: 87, week: 5, q: "다수 사설 IP가 공인 IP와 포트 번호 조합으로 외부 통신하는 방식은?", opts: ["PAT(NAT Overload)", "Static 1:1", "ARP Proxy", "STP 차단"], ans: 0, exp: "PAT는 포트 번호로 세션을 구분해 다수 호스트를 변환합니다." },
    { id: 88, week: 5, q: "내부 IP와 외부 IP를 1:1 고정 매핑하는 방식은?", opts: ["Static NAT", "PAT", "Dynamic Pool", "포트포워딩만"], ans: 0, exp: "Static NAT는 1:1 고정 주소 변환입니다." },
    { id: 89, week: 5, q: "GRE 터널링의 특징으로 알맞은 것은?", opts: ["다양한 프로토콜 캡슐화 가능하나 기본 암호화는 없음", "기본 AES-256 암호화 포함", "L1 신호 전송", "DNS 해석"], ans: 0, exp: "GRE 자체는 암호화 기능이 없으므로 IPsec과 함께 씁니다." },
    { id: 90, week: 5, q: "GRE over IPsec을 쓰는 주된 이유는?", opts: ["GRE 터널 트래픽의 암호화·무결성·인증 확보", "패킷 10바이트 고정", "MAC 제거", "방화벽 해제"], ans: 0, exp: "GRE 터널 위에 IPsec을 결합해 기밀성과 무결성을 보호합니다." },
    { id: 91, week: 5, q: "IPsec에서 암호화와 무결성·인증을 제공하는 대표 프로토콜은?", opts: ["ESP", "HTTP", "FTP", "TFTP"], ans: 0, exp: "ESP는 페이로드 암호화와 인증·무결성을 제공합니다." },
    { id: 92, week: 5, q: "IPsec 키 교환 및 SA 협상 프로토콜 계열은?", opts: ["IKE", "ARP", "IGMP", "LLDP"], ans: 0, exp: "IKE(IKEv1/IKEv2)가 키와 SA를 협상합니다." },
    { id: 93, week: 5, q: "단일 호스트 192.168.1.10과 같은 와일드카드 표기는?", opts: ["192.168.1.10 0.0.0.0", "192.168.1.10 255.255.255.255", "192.168.1.10 0.0.0.255", "any"], ans: 0, exp: "전체 32비트를 대조하려면 와일드카드 0.0.0.0을 씁니다." },
    { id: 94, week: 5, q: "ACL에서 모든 주소를 뜻하는 키워드는?", opts: ["any", "none", "local", "loopback"], ans: 0, exp: "`any`는 0.0.0.0 255.255.255.255와 같습니다." },
    { id: 95, week: 5, q: "내부 네트워크의 실제 호스트 주소를 뜻하는 NAT 용어는?", opts: ["Inside Local", "Outside Global", "Root Cost", "Designated Port"], ans: 0, exp: "Inside Local은 내부 측 실제 주소입니다." },
    { id: 96, week: 5, q: "외부 인터넷 대상이 가진 공인 IP를 뜻하는 NAT 용어는?", opts: ["Outside Global", "Inside Local", "Native VLAN", "Sticky MAC"], ans: 0, exp: "Outside Global은 외부 네트워크의 글로벌 IP 주소입니다." },
    { id: 97, week: 5, q: "기본 GRE 헤더의 크기는?", opts: ["4바이트", "12바이트", "20바이트", "64바이트"], ans: 0, exp: "표준 GRE 기본 헤더는 4바이트입니다." },
    { id: 98, week: 5, q: "ACL 항목 평가 순서와 첫 일치 시 동작은?", opts: ["위에서 아래로 순차 검사 후 처음 일치 규칙 즉시 적용", "끝까지 합산 후 다수결", "아래에서 위로 역순", "로그만 남김"], ans: 0, exp: "ACL은 위에서부터 첫 매치(First Match) 규칙을 적용합니다." },
    { id: 99, week: 5, q: "NAT 변환에 inside/outside 인터페이스와 함께 필요한 것은?", opts: ["변환 대상 트래픽 지정 ACL(및 Pool/overload)", "Telnet 서버", "FTP 익명", "STP 끄기"], ans: 0, exp: "변환할 트래픽을 걸러내는 ACL과 NAT 규칙이 필요합니다." },
    { id: 100, week: 5, q: "ESP가 AH와 다른 핵심 차이점은?", opts: ["ESP는 페이로드 암호화를 지원함", "AH가 암호화 지원", "ESP는 무결성 미지원", "L2 전용"], ans: 0, exp: "ESP는 페이로드 암호화를 지원하며 AH는 암호화가 없습니다." }
  ];

  let posts = loadPosts();
  let prologueData = loadPrologue();
  let activeTab = "prologue";
  let currentWeek = "all";
  let searchQuery = "";
  let activePostId = null;
  let editingPostId = null;
  let isAdminMode = false;
  let allStrengthsExpanded = true;
  let currentMiniQuestion = null;
  let miniCorrectCount = 0;

  function loadPosts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_POSTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return Array.isArray(window.INITIAL_POSTS) ? [...window.INITIAL_POSTS] : [];
  }

  function savePosts() {
    try {
      localStorage.setItem(STORAGE_KEY_POSTS, JSON.stringify(posts));
    } catch (e) {}
  }

  function loadPrologue() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PROLOGUE);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.strengths) && parsed.strengths.length === 3) return parsed;
      }
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_PROLOGUE));
  }

  function savePrologue() {
    try {
      localStorage.setItem(STORAGE_KEY_PROLOGUE, JSON.stringify(prologueData));
    } catch (e) {}
  }

  function switchTab(nextTab) {
    activeTab = nextTab === "archive" ? "archive" : "prologue";

    const proBtn = document.getElementById("tab-prologue-btn");
    const arcBtn = document.getElementById("tab-archive-btn");
    const proView = document.getElementById("view-prologue");
    const arcView = document.getElementById("view-archive");
    const archiveSidebarBoxes = document.querySelectorAll(".archive-only-box");

    const isArchive = activeTab === "archive";

    if (proBtn) {
      proBtn.classList.toggle("is-active", !isArchive);
      proBtn.setAttribute("aria-pressed", String(!isArchive));
    }
    if (arcBtn) {
      arcBtn.classList.toggle("is-active", isArchive);
      arcBtn.setAttribute("aria-pressed", String(isArchive));
    }
    if (proView) proView.hidden = isArchive;
    if (arcView) arcView.hidden = !isArchive;

    archiveSidebarBoxes.forEach(function (box) {
      box.hidden = !isArchive;
    });

    if (isArchive) {
      showListView();
    }
  }

  function updateStats() {
    const avgEl = document.getElementById("avg-accuracy");
    const totalQEl = document.getElementById("total-questions");
    const totalPEl = document.getElementById("total-posts");

    let sumCorrect = 0;
    let sumTotal = 0;
    let scoreCount = 0;
    let sumAccuracy = 0;

    posts.forEach(function (post) {
      const c = Number(post.correct);
      const t = Number(post.total);
      if (Number.isFinite(c) && Number.isFinite(t) && t > 0) {
        sumCorrect += c;
        sumTotal += t;
        sumAccuracy += (c / t) * 100;
        scoreCount += 1;
      }
    });

    if (avgEl) avgEl.textContent = (scoreCount > 0 ? (sumAccuracy / scoreCount).toFixed(1) : "0.0") + "%";
    if (totalQEl) totalQEl.textContent = sumCorrect + " / " + sumTotal;
    if (totalPEl) totalPEl.textContent = posts.length + "건";
  }

  function renderCategories() {
    const listEl = document.getElementById("category-list");
    if (!listEl) return;

    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    posts.forEach(function (post) {
      const w = Number(post.week);
      if (counts[w] !== undefined) counts[w] += 1;
    });

    const items = [
      { key: "all", label: "전체보기", count: posts.length },
      { key: "1", label: "1주차", count: counts[1] },
      { key: "2", label: "2주차", count: counts[2] },
      { key: "3", label: "3주차", count: counts[3] },
      { key: "4", label: "4주차", count: counts[4] },
      { key: "5", label: "5주차", count: counts[5] },
      { key: "6", label: "6주차", count: counts[6] }
    ];

    listEl.innerHTML = "";
    items.forEach(function (item) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cat-btn" + (currentWeek === item.key ? " active" : "");

      const labelSpan = document.createElement("span");
      labelSpan.textContent = item.label;

      const countSpan = document.createElement("span");
      countSpan.className = "cat-count";
      countSpan.textContent = String(item.count);

      btn.appendChild(labelSpan);
      btn.appendChild(countSpan);
      btn.addEventListener("click", function () {
        currentWeek = item.key;
        switchTab("archive");
        showListView();
        renderCategories();
        renderPosts();
      });

      li.appendChild(btn);
      listEl.appendChild(li);
    });
  }

  function renderPrologue() {
    const introEl = document.getElementById("prologue-intro-text");
    const accEl = document.getElementById("prologue-accordion");
    const toggleAllBtn = document.getElementById("toggle-all-strengths-btn");
    if (!accEl) return;

    if (introEl) introEl.textContent = prologueData.intro || DEFAULT_PROLOGUE.intro;
    if (toggleAllBtn) {
      toggleAllBtn.textContent = allStrengthsExpanded ? "전체 접기 ▲" : "전체 펼치기 ▼";
      toggleAllBtn.setAttribute("aria-expanded", String(allStrengthsExpanded));
    }

    accEl.innerHTML = "";
    prologueData.strengths.forEach(function (item) {
      const card = document.createElement("div");
      card.className = "acc-card";

      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "acc-trigger";

      const titleSpan = document.createElement("span");
      titleSpan.textContent = item.title;

      const arrowSpan = document.createElement("span");
      arrowSpan.className = "acc-arrow";
      arrowSpan.textContent = allStrengthsExpanded ? "▲" : "▼";

      trigger.appendChild(titleSpan);
      trigger.appendChild(arrowSpan);

      const bodyDiv = document.createElement("div");
      bodyDiv.className = "acc-body";
      bodyDiv.textContent = item.body;
      bodyDiv.hidden = !allStrengthsExpanded;

      trigger.addEventListener("click", function () {
        const nextOpen = bodyDiv.hidden;
        bodyDiv.hidden = !nextOpen;
        arrowSpan.textContent = nextOpen ? "▲" : "▼";
      });

      card.appendChild(trigger);
      card.appendChild(bodyDiv);
      accEl.appendChild(card);
    });
  }

  function renderPosts() {
    const listEl = document.getElementById("post-list");
    const headingEl = document.getElementById("board-heading");
    const countEl = document.getElementById("post-count-label");
    if (!listEl) return;

    if (headingEl) headingEl.textContent = currentWeek === "all" ? "전체보기" : currentWeek + "주차 학습 기록";

    const q = searchQuery.trim().toLowerCase();
    const filtered = posts.filter(function (post) {
      const weekOk = currentWeek === "all" || String(post.week) === String(currentWeek);
      if (!weekOk) return false;
      if (!q) return true;
      const bodyText = Array.isArray(post.content) ? post.content.join(" ") : (post.content || "");
      const hay = [post.title || "", post.summary || "", post.topic || "", bodyText].join(" ").toLowerCase();
      return hay.includes(q);
    });

    if (countEl) countEl.textContent = filtered.length + "개의 글";
    listEl.innerHTML = "";

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "조건에 맞는 학습 기록이 없습니다.";
      listEl.appendChild(empty);
      return;
    }

    filtered.forEach(function (post) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "post-row";

      const meta = document.createElement("div");
      meta.className = "post-row-meta";

      const weekBadge = document.createElement("span");
      weekBadge.className = "cat-badge";
      weekBadge.textContent = post.week + "주차";
      meta.appendChild(weekBadge);

      if (post.topic) {
        const subBadge = document.createElement("span");
        subBadge.className = "subtopic-badge";
        subBadge.textContent = post.topic;
        meta.appendChild(subBadge);
      }

      if (Number(post.total) > 0) {
        const pct = ((Number(post.correct) / Number(post.total)) * 100).toFixed(1);
        const scoreBadge = document.createElement("span");
        scoreBadge.className = "score-badge";
        scoreBadge.textContent = post.correct + "/" + post.total + " (" + pct + "%)";
        meta.appendChild(scoreBadge);
      }

      const dateSpan = document.createElement("span");
      dateSpan.textContent = post.date || "";
      meta.appendChild(dateSpan);

      const titleH3 = document.createElement("h3");
      titleH3.className = "post-row-title";
      titleH3.textContent = post.title;

      const summaryP = document.createElement("p");
      summaryP.className = "post-row-summary";
      summaryP.textContent = post.summary || "";

      btn.appendChild(meta);
      btn.appendChild(titleH3);
      btn.appendChild(summaryP);
      btn.addEventListener("click", function () {
        openPostReader(post.id);
      });

      listEl.appendChild(btn);
    });
  }

  function showListView() {
    const boardSec = document.getElementById("board-section");
    const readerSec = document.getElementById("reader-section");
    const editorSec = document.getElementById("editor-section");
    if (boardSec) boardSec.hidden = false;
    if (readerSec) readerSec.hidden = true;
    if (editorSec) editorSec.hidden = true;
  }

  function openPostReader(postId) {
    switchTab("archive");
    const target = posts.find(function (p) { return p.id === postId; });
    if (!target) return;
    activePostId = target.id;

    const boardSec = document.getElementById("board-section");
    const readerSec = document.getElementById("reader-section");
    const editorSec = document.getElementById("editor-section");
    if (boardSec) boardSec.hidden = true;
    if (editorSec) editorSec.hidden = true;
    if (readerSec) readerSec.hidden = false;

    const badgesEl = document.getElementById("reader-badges");
    const titleEl = document.getElementById("reader-title");
    const dateEl = document.getElementById("reader-date");
    const bodyEl = document.getElementById("reader-body");
    const adminActionsEl = document.getElementById("reader-admin-actions");

    if (badgesEl) {
      badgesEl.innerHTML = '<span class="cat-badge">' + target.week + "주차</span>";
      if (target.topic) {
        badgesEl.innerHTML += '<span class="subtopic-badge">' + target.topic + "</span>";
      }
      if (Number(target.total) > 0) {
        const pct = ((Number(target.correct) / Number(target.total)) * 100).toFixed(1);
        badgesEl.innerHTML += '<span class="score-badge">' + target.correct + "/" + target.total + " (" + pct + "%)</span>";
      }
    }
    if (titleEl) titleEl.textContent = target.title;
    if (dateEl) dateEl.textContent = "작성일: " + (target.date || "");
    if (bodyEl) {
      bodyEl.textContent = Array.isArray(target.content) ? target.content.join("\n\n") : (target.content || "");
    }
    if (adminActionsEl) adminActionsEl.hidden = !isAdminMode;

    readerSec.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openPostEditor(existingPost) {
    switchTab("archive");
    editingPostId = existingPost ? existingPost.id : null;

    const boardSec = document.getElementById("board-section");
    const readerSec = document.getElementById("reader-section");
    const editorSec = document.getElementById("editor-section");
    const headingEl = document.getElementById("editor-heading");
    const statusEl = document.getElementById("editor-status");

    if (boardSec) boardSec.hidden = true;
    if (readerSec) readerSec.hidden = true;
    if (editorSec) editorSec.hidden = false;
    if (statusEl) statusEl.textContent = "";

    const weekInput = document.getElementById("post-week");
    const topicInput = document.getElementById("post-topic");
    const titleInput = document.getElementById("post-title");
    const dateInput = document.getElementById("post-date");
    const correctInput = document.getElementById("post-correct");
    const totalInput = document.getElementById("post-total");
    const summaryInput = document.getElementById("post-summary");
    const contentInput = document.getElementById("post-content");

    if (existingPost) {
      if (headingEl) headingEl.textContent = "학습 기록 수정";
      if (weekInput) weekInput.value = String(existingPost.week || 5);
      if (topicInput) topicInput.value = existingPost.topic || "";
      if (titleInput) titleInput.value = existingPost.title || "";
      if (dateInput) dateInput.value = existingPost.date || new Date().toISOString().slice(0, 10);
      if (correctInput) correctInput.value = String(existingPost.correct || 0);
      if (totalInput) totalInput.value = String(existingPost.total || 0);
      if (summaryInput) summaryInput.value = existingPost.summary || "";
      if (contentInput) {
        contentInput.value = Array.isArray(existingPost.content) ? existingPost.content.join("\n\n") : (existingPost.content || "");
      }
    } else {
      if (headingEl) headingEl.textContent = "새 학습 기록 작성";
      if (weekInput) weekInput.value = currentWeek !== "all" ? String(currentWeek) : "5";
      if (topicInput) topicInput.value = "";
      if (titleInput) titleInput.value = "";
      if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
      if (correctInput) correctInput.value = "0";
      if (totalInput) totalInput.value = "0";
      if (summaryInput) summaryInput.value = "";
      if (contentInput) contentInput.value = "";
    }

    editorSec.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleSavePost(event) {
    event.preventDefault();
    const week = Number(document.getElementById("post-week").value) || 5;
    const topic = document.getElementById("post-topic").value.trim();
    const title = document.getElementById("post-title").value.trim();
    const date = document.getElementById("post-date").value || new Date().toISOString().slice(0, 10);
    const correct = Math.max(0, Number(document.getElementById("post-correct").value) || 0);
    const total = Math.max(0, Number(document.getElementById("post-total").value) || 0);
    const summary = document.getElementById("post-summary").value.trim();
    const rawContent = document.getElementById("post-content").value.trim();
    const statusEl = document.getElementById("editor-status");

    if (!title) {
      if (statusEl) statusEl.textContent = "제목을 입력해 주세요.";
      return;
    }

    const contentArr = rawContent ? rawContent.split(/\n\s*\n/).map(function (s) { return s.trim(); }).filter(Boolean) : [];

    if (editingPostId) {
      posts = posts.map(function (p) {
        if (p.id !== editingPostId) return p;
        return Object.assign({}, p, {
          week: week,
          topic: topic,
          title: title,
          date: date,
          correct: correct,
          total: total,
          summary: summary,
          content: contentArr
        });
      });
    } else {
      posts.unshift({
        id: "post-" + Date.now(),
        week: week,
        topic: topic,
        title: title,
        date: date,
        correct: correct,
        total: total,
        summary: summary,
        content: contentArr
      });
    }

    savePosts();
    updateStats();
    renderCategories();
    renderPosts();
    showListView();
  }

  function applyAdminMode(nextState) {
    isAdminMode = Boolean(nextState);
    const editProBtn = document.getElementById("edit-prologue-btn");
    const adminActionsEl = document.getElementById("reader-admin-actions");
    const secretBtn = document.getElementById("secret-admin-btn");
    if (editProBtn) editProBtn.hidden = !isAdminMode;
    if (adminActionsEl) adminActionsEl.hidden = !isAdminMode;
    if (secretBtn) secretBtn.title = isAdminMode ? "관리자 모드 활성" : "관리자 모드 전환";
  }

  function openPrologueEditor() {
    const viewEl = document.getElementById("prologue-view");
    const editorEl = document.getElementById("prologue-editor");
    const fieldsEl = document.getElementById("prologue-editor-fields");
    if (!viewEl || !editorEl || !fieldsEl) return;

    viewEl.hidden = true;
    editorEl.hidden = false;
    fieldsEl.innerHTML = "";

    prologueData.strengths.forEach(function (item, idx) {
      const block = document.createElement("div");
      block.className = "pro-edit-block";

      const titleInp = document.createElement("input");
      titleInp.type = "text";
      titleInp.value = item.title;
      titleInp.dataset.index = String(idx);
      titleInp.dataset.field = "title";

      const bodyArea = document.createElement("textarea");
      bodyArea.rows = 4;
      bodyArea.value = item.body;
      bodyArea.dataset.index = String(idx);
      bodyArea.dataset.field = "body";

      block.appendChild(titleInp);
      block.appendChild(bodyArea);
      fieldsEl.appendChild(block);
    });
  }

  function savePrologueEditor() {
    const fieldsEl = document.getElementById("prologue-editor-fields");
    const viewEl = document.getElementById("prologue-view");
    const editorEl = document.getElementById("prologue-editor");
    if (!fieldsEl) return;

    fieldsEl.querySelectorAll("[data-index]").forEach(function (el) {
      const idx = Number(el.dataset.index);
      const field = el.dataset.field;
      if (prologueData.strengths[idx] && field) {
        prologueData.strengths[idx][field] = el.value;
      }
    });

    savePrologue();
    renderPrologue();
    if (editorEl) editorEl.hidden = true;
    if (viewEl) viewEl.hidden = false;
  }

  // 위젯 내부 폭죽
  function launchWidgetFireworks() {
    const widget = document.getElementById("mini-quiz-section");
    if (!widget) return;

    const oldCanvas = widget.querySelector(".quiz-firework-canvas");
    if (oldCanvas) oldCanvas.remove();

    const canvas = document.createElement("canvas");
    canvas.className = "quiz-firework-canvas";
    canvas.width = Math.max(widget.clientWidth, 120);
    canvas.height = Math.max(widget.clientHeight, 120);
    widget.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const colors = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#ec4899", "#eab308"];
    const particles = [];

    function burst(x, y) {
      for (let i = 0; i < 20; i++) {
        const angle = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.25;
        const speed = 1.1 + Math.random() * 2.8;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          size: 2 + Math.random() * 2,
          color: colors[Math.floor(Math.random() * colors.length)],
          gravity: 0.08
        });
      }
    }

    burst(canvas.width * 0.3, canvas.height * 0.35);
    burst(canvas.width * 0.7, canvas.height * 0.35);

    let frame = 0;
    function step() {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (frame === 10) burst(canvas.width * 0.5, canvas.height * 0.5);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.alpha -= 0.03;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (particles.length > 0 && frame < 70) {
        requestAnimationFrame(step);
      } else {
        canvas.remove();
      }
    }

    requestAnimationFrame(step);
  }

  function pickNextMiniQuestion() {
    const idx = Math.floor(Math.random() * QUIZ_BANK_100.length);
    currentMiniQuestion = QUIZ_BANK_100[idx];

    const tagEl = document.getElementById("mini-quiz-tag");
    const bodyEl = document.getElementById("mini-quiz-body");
    const fbEl = document.getElementById("mini-quiz-feedback");

    if (tagEl) tagEl.textContent = currentMiniQuestion.week + "주차 · #" + currentMiniQuestion.id;
    if (fbEl) fbEl.textContent = "";
    if (!bodyEl) return;

    bodyEl.innerHTML = "";
    const qP = document.createElement("p");
    qP.className = "quiz-question";
    qP.textContent = currentMiniQuestion.q;
    bodyEl.appendChild(qP);

    const optsWrap = document.createElement("div");
    optsWrap.className = "quiz-options";

    currentMiniQuestion.opts.forEach(function (optText, optIdx) {
      const label = document.createElement("label");
      label.className = "quiz-opt-label";

      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "mini-quiz-choice";
      radio.value = String(optIdx);

      const span = document.createElement("span");
      span.textContent = (optIdx + 1) + ") " + optText;

      label.appendChild(radio);
      label.appendChild(span);
      optsWrap.appendChild(label);
    });

    bodyEl.appendChild(optsWrap);
  }

  function checkMiniQuestion() {
    if (!currentMiniQuestion) return;
    const selected = document.querySelector('input[name="mini-quiz-choice"]:checked');
    const fbEl = document.getElementById("mini-quiz-feedback");
    const streakEl = document.getElementById("mini-quiz-streak");
    if (!fbEl) return;

    if (!selected) {
      fbEl.textContent = "보기를 하나 선택해 주세요.";
      return;
    }

    const chosen = Number(selected.value);
    if (chosen === currentMiniQuestion.ans) {
      miniCorrectCount += 1;
      if (streakEl) streakEl.textContent = "정답 " + miniCorrectCount + "회";
      fbEl.textContent = "정답입니다! " + currentMiniQuestion.exp;
      launchWidgetFireworks();
    } else {
      fbEl.textContent =
        "오답입니다. 정답: " +
        (currentMiniQuestion.ans + 1) +
        ") " +
        currentMiniQuestion.opts[currentMiniQuestion.ans] +
        " — " +
        currentMiniQuestion.exp;
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    const proTabBtn = document.getElementById("tab-prologue-btn");
    const arcTabBtn = document.getElementById("tab-archive-btn");
    const goArchiveBtn = document.getElementById("go-archive-from-prologue-btn");
    const brandHomeLink = document.getElementById("brand-home-link");

    if (proTabBtn) {
      proTabBtn.addEventListener("click", function () {
        switchTab("prologue");
      });
    }
    if (arcTabBtn) {
      arcTabBtn.addEventListener("click", function () {
        switchTab("archive");
      });
    }
    if (goArchiveBtn) {
      goArchiveBtn.addEventListener("click", function () {
        switchTab("archive");
      });
    }
    if (brandHomeLink) {
      brandHomeLink.addEventListener("click", function () {
        switchTab("prologue");
      });
    }

    const searchInput = document.getElementById("search-input");
    if (searchInput) {
      searchInput.addEventListener("input", function (e) {
        searchQuery = e.target.value || "";
        renderPosts();
      });
    }

    const toggleAllBtn = document.getElementById("toggle-all-strengths-btn");
    if (toggleAllBtn) {
      toggleAllBtn.addEventListener("click", function () {
        allStrengthsExpanded = !allStrengthsExpanded;
        renderPrologue();
      });
    }

    const editProBtn = document.getElementById("edit-prologue-btn");
    if (editProBtn) editProBtn.addEventListener("click", openPrologueEditor);

    const saveProBtn = document.getElementById("save-prologue-btn");
    if (saveProBtn) saveProBtn.addEventListener("click", savePrologueEditor);

    const cancelProBtn = document.getElementById("cancel-prologue-btn");
    if (cancelProBtn) {
      cancelProBtn.addEventListener("click", function () {
        document.getElementById("prologue-editor").hidden = true;
        document.getElementById("prologue-view").hidden = false;
      });
    }

    const openEditorBtn = document.getElementById("open-editor-btn");
    if (openEditorBtn) {
      openEditorBtn.addEventListener("click", function () {
        openPostEditor(null);
      });
    }

    const inlineWriteBtn = document.getElementById("inline-write-btn");
    if (inlineWriteBtn) {
      inlineWriteBtn.addEventListener("click", function () {
        openPostEditor(null);
      });
    }

    const backBtns = [document.getElementById("back-to-list-btn"), document.getElementById("back-to-list-bottom-btn")];
    backBtns.forEach(function (btn) {
      if (btn) btn.addEventListener("click", showListView);
    });

    const editPostBtn = document.getElementById("edit-post-btn");
    if (editPostBtn) {
      editPostBtn.addEventListener("click", function () {
        const target = posts.find(function (p) { return p.id === activePostId; });
        if (target) openPostEditor(target);
      });
    }

    const deletePostBtn = document.getElementById("delete-post-btn");
    if (deletePostBtn) {
      deletePostBtn.addEventListener("click", function () {
        if (!activePostId) return;
        posts = posts.filter(function (p) { return p.id !== activePostId; });
        activePostId = null;
        savePosts();
        updateStats();
        renderCategories();
        renderPosts();
        showListView();
      });
    }

    const postForm = document.getElementById("post-form");
    if (postForm) postForm.addEventListener("submit", handleSavePost);

    const cancelEditorBtn = document.getElementById("cancel-editor-btn");
    if (cancelEditorBtn) cancelEditorBtn.addEventListener("click", showListView);

    const changePhotoBtn = document.getElementById("change-photo-btn");
    if (changePhotoBtn) {
      changePhotoBtn.addEventListener("click", function () {
        const img = document.getElementById("profile-img");
        if (!img) return;
        const nextSrc = prompt("프로필 이미지 경로를 입력하세요:", img.getAttribute("src") || "./스크린샷%202026-12-15%20142454.png");
        if (nextSrc && nextSrc.trim()) {
          img.style.display = "";
          img.src = nextSrc.trim();
        }
      });
    }

    const secretBtn = document.getElementById("secret-admin-btn");
    if (secretBtn) {
      secretBtn.addEventListener("click", function () {
        applyAdminMode(!isAdminMode);
      });
    }

    const miniCheckBtn = document.getElementById("mini-quiz-check-btn");
    if (miniCheckBtn) miniCheckBtn.addEventListener("click", checkMiniQuestion);

    const miniNextBtn = document.getElementById("mini-quiz-next-btn");
    if (miniNextBtn) miniNextBtn.addEventListener("click", pickNextMiniQuestion);

    switchTab("prologue");
    updateStats();
    renderCategories();
    renderPrologue();
    renderPosts();
    pickNextMiniQuestion();
  });
})();
