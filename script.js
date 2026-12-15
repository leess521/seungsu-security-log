(function () {
  const STORAGE_KEY_POSTS = "seungsu_security_log_posts_v1";
  const STORAGE_KEY_PROLOGUE = "seungsu_security_log_prologue_v1";

  const DEFAULT_PROLOGUE = {
    intro: "화려한 포장보다 매일 쌓이는 기록과 검증을 믿습니다. 각 항목을 눌러 세부 내용을 확인하실 수 있습니다.",
    strengths: [
      {
        title: "1. 피크타임 병목 해소와 명확한 구두 전달 (현장 소통, 위기 대응, 문제 해결)",
        situation: "다수 주문이 동시에 몰리는 피크타임 주방에서 조리 순서 혼선과 음식 서비스 지연(한 테이블 당 20분 내에 서비스가 기준이었으나 그 이상 딜레이가 됨)이 발생했습니다.",
        action: "주방 책임자로서 우선순위 기준을 세우고 협업이 필요한 파트의 경우 동선 최적화 및 전처리 작업량을 피크 시간대에 맞게 조절(기존 준비량에서 피크타임 대비 30% 증량하여 작업)하였습니다. 또한 예약자 현황에 맞춰 당일 서비스 특이사항을 체크하여 매일 서비스타임 시작 전 미팅을 통해 오퍼레이션이 원활할 수 있게 조율 하였습니다.",
        result: "조리 동선이 정비되어 음식 서비스 흐름이 안정(20분 내로 모든 테이블 음식이 서비스)되었고, 전처리 작업량 기준 재확립으로 피크 타임 주방 근무 직원의 업무 가중화가 해결 되었습니다.",
        evidence: "10년간의 주방 경력과 책임자 실무 경험"
      },
      {
        title: "2. 자체 문제 출제와 보고서화 기반의 자기주도 학습 (검증, 기록화)",
        situation: "IT 비전공 상태에서 정보보안 기초와 네트워크 기본 개념, 리눅스 활용법 등 기본적인 내용들의 전문성을 확립해야 했습니다.",
        action: "수업 후 핵심 내용을 보고서 형태로 정리하고, 스스로 문제를 만들어 풀이하며 오디오 스크립트로 이동 시간과 쉬는 시간, 식사 시간까지 알뜰하게 활용하여 반복 학습 하였습니다.",
        result: "1주차 보안 기초, 제로트러스트(9회차 86문항, 88.4%·최종 평가 100%)와 2주차 네트워크, 서브네팅(85.0%)에 이어, 4~5주차 심화 네트워크 평가에서도 1회차 43.3%(13/30)에서 오답 복기 후 2회차 96.7%(58/60)로 53.4%p 끌어올리며 전 과정 누적 196문항 기준 평균 정답률 83.7%를 달성했습니다.",
        evidence: "주차별 아카이빙 게시판의 학습 보고서 및 자체 문제 풀이 기록"
      },
      {
        title: "3. 반복 훈련을 통한 기본기 축적 (장기 지속력, 디테일)",
        situation: "단기간에 눈에 띄는 성과가 나기 어려운 기술, 기초 역량 훈련 과정의 반복으로 꾸준함의 중요성을 깨닫게 됨.",
        action: "중학교 시절 클래식 트럼펫 연주와 주짓수 수련에서 익힌 기초 반복 습관을 학습과 운동 루틴에 그대로 적용했습니다.",
        result: "흔들리는 날에도 정해진 학습·기록 단위를 이어가며 장기 과제를 완주할 수 있는 기준을 유지했습니다.",
        evidence: "장기 수련 경험과 주간 단위 학습·복기 기록 지속"
      }
    ]
  };

  // 복습 전 범위 100문제 풀 (1주차 20문항 + 2주차 20문항 + 3주차 20문항 + 4주차 20문항 + 5주차 20문항)
  const QUIZ_BANK_100 = [
    // [1주차: 정보보안 기초·CIA·위험관리·제로트러스트·진법] (1~20)
    { id: 1, week: 1, q: "정보보안 3대 요소(CIA) 중 인가되지 않은 접근이나 노출로부터 데이터를 보호하는 성질은?", opts: ["기밀성(Confidentiality)", "무결성(Integrity)", "가용성(Availability)", "부인방지(Non-repudiation)"], ans: 0, exp: "기밀성은 허가된 사용자만 정보에 접근할 수 있도록 보장하는 성질입니다." },
    { id: 2, week: 1, q: "데이터가 전송·저장 중 무단으로 위·변조되거나 훼손되지 않고 정확성을 유지하는 성질은?", opts: ["기밀성", "무결성", "가용성", "식별성"], ans: 1, exp: "무결성은 정보의 정확성과 완전성을 뜻하며 해시·MAC 등으로 검증합니다." },
    { id: 3, week: 1, q: "인가된 사용자가 필요할 때 정보와 시스템 자원에 제때 접근할 수 있도록 보장하는 요소는?", opts: ["기밀성", "무결성", "가용성", "책임추적성"], ans: 2, exp: "가용성은 서비스 연속성과 접근 가능성을 의미합니다." },
    { id: 4, week: 1, q: "제로 트러스트(Zero Trust) 모델의 핵심 기본 원칙으로 가장 알맞은 것은?", opts: ["내부망은 무조건 신뢰한다", "절대 신뢰하지 않고 항상 검증한다", "방화벽 경계만 두꺼우면 충분하다", "로그인 1회로 모든 권한을 영구 부여한다"], ans: 1, exp: "제로 트러스트는 내부·외부 구분 없이 'Never Trust, Always Verify'를 적용합니다." },
    { id: 5, week: 1, q: "위험 대응 전략 중 취약점 자체를 없애거나 해당 기능을 중단해 위험 원인을 제거하는 방식은?", opts: ["위험 회피(Avoidance)", "위험 전가(Transfer)", "위험 수용(Acceptance)", "위험 완화(Mitigation)"], ans: 0, exp: "위험 회피는 위험을 유발하는 활동이나 시스템을 배제·중단하는 방식입니다." },
    { id: 6, week: 1, q: "보험 가입이나 외주 위탁을 통해 재무적·운영적 위험 일부를 제3자에게 넘기는 대응 전략은?", opts: ["위험 회피", "위험 전가", "위험 수용", "위험 식별"], ans: 1, exp: "위험 전가는 보험·계약 등을 통해 위험 부담을 타 주체와 나누거나 이전합니다." },
    { id: 7, week: 1, q: "10진수 25를 2진수로 올바르게 변환한 것은?", opts: ["11001", "10101", "11101", "10011"], ans: 0, exp: "16 + 8 + 1 = 25이므로 2진수로 11001입니다." },
    { id: 8, week: 1, q: "16진수 2F를 10진수로 변환한 값은?", opts: ["31", "45", "47", "63"], ans: 2, exp: "(2 × 16) + 15 = 32 + 15 = 47입니다." },
    { id: 9, week: 1, q: "10진수 192를 16진수로 표기한 것은?", opts: ["0xA0", "0xB0", "0xC0", "0xD0"], ans: 2, exp: "192 ÷ 16 = 12(C), 나머지 0이므로 0xC0입니다." },
    { id: 10, week: 1, q: "2진수 10110100을 16진수로 변환한 것은?", opts: ["0xB4", "0xA4", "0xC4", "0x94"], ans: 0, exp: "1011(11=B)과 0100(4)이므로 0xB4입니다." },
    { id: 11, week: 1, q: "최소 권한 원칙(Principle of Least Privilege)의 목적은?", opts: ["관리자 비밀번호를 공유하기 위함", "업무 수행에 꼭 필요한 최소한의 권한만 부여해 침해 확산을 줄이기 위함", "모든 사용자에게 읽기·쓰기 권한을 주기 위함", "로그 기록을 줄이기 위함"], ans: 1, exp: "계정이 탈취되더라도 피해 범위를 최소화하기 위해 최소 권한만 부여합니다." },
    { id: 12, week: 1, q: "심층 방어(Defense in Depth)의 특징으로 알맞은 것은?", opts: ["단일 보안 장비에만 의존한다", "네트워크·호스트·애플리케이션·데이터 등 다층 통제를 적용한다", "보안 패치를 생략한다", "방화벽만 있으면 충분하다"], ans: 1, exp: "한 계층이 뚫리더라도 다른 계층의 통제가 방어하도록 다중 방어선을 구축합니다." },
    { id: 13, week: 1, q: "취약점 진단과 모의해킹의 차이로 가장 적절한 설명은?", opts: ["둘 다 공격 시뮬레이션만 한다", "취약점 진단은 결함·설정 미비를 체계적으로 탐지하고, 모의해킹은 실제 공격 시나리오로 침투 가능성과 영향을 검증한다", "모의해킹은 사전 승인 없이 수행한다", "취약점 진단은 소스 코드만 본다"], ans: 1, exp: "취약점 점검/진단과 모의해킹은 목적과 검증 방식에서 차이가 있습니다." },
    { id: 14, week: 1, q: "1바이트(Byte)는 몇 비트로 구성되는가?", opts: ["4비트", "8비트", "16비트", "32비트"], ans: 1, exp: "1바이트는 8비트로 이루어집니다." },
    { id: 15, week: 1, q: "2진수 00001111과 11110000을 비트 단위 AND 연산한 결과는?", opts: ["00000000", "11111111", "00001111", "11110000"], ans: 0, exp: "서로 겹치는 1 비트가 없으므로 모두 0(00000000)이 됩니다." },
    { id: 16, week: 1, q: "2진수 00001111과 10100000을 비트 단위 OR 연산한 16진수 값은?", opts: ["0xAF", "0xFF", "0xA0", "0x0F"], ans: 0, exp: "10101111(2진수) = A(1010) + F(1111) = 0xAF입니다." },
    { id: 17, week: 1, q: "위험(Risk)을 구성하는 대표적 요소 조합으로 가장 알맞은 것은?", opts: ["자산 가치 · 위협 · 취약점", "운영체제 · 브라우저 · 모니터", "IP 주소 · MAC 주소 · 포트 번호", "키보드 · 마우스 · 케이블"], ans: 0, exp: "위험은 자산, 위협, 취약점 및 발생 가능성·영향도로 평가합니다." },
    { id: 18, week: 1, q: "행위가 발생한 뒤 누가 어떤 행동을 했는지 추적할 수 있게 하는 보안 특성은?", opts: ["책임추적성(Accountability)", "가용성", "압축성", "휘발성"], ans: 0, exp: "로그와 감사 추적을 통해 행위자를 특정할 수 있는 성질이 책임추적성입니다." },
    { id: 19, week: 1, q: "10진수 100을 2진수로 나타낸 것은?", opts: ["1100100", "1010100", "1110100", "1100010"], ans: 0, exp: "64 + 32 + 4 = 100이므로 1100100입니다." },
    { id: 20, week: 1, q: "제로 트러스트에서 정책 결정과 접근 제어를 중앙에서 판단하는 논리적 구성 요소는?", opts: ["정책 엔진/정책 결정 지점(PDP)과 정책 집행 지점(PEP)", "허브와 리피터", "CRT 모니터", "아날로그 모뎀"], ans: 0, exp: "접근 요청을 평가하는 정책 결정 지점과 실제 차단/허용을 집행하는 지점이 핵심입니다." },

    // [2주차: OSI 7계층·캡슐화·이더넷·케이블·VLAN·IPv4 서브네팅] (21~40)
    { id: 21, week: 2, q: "OSI 7계층 중 전송 계층(4계층)의 데이터 프로토콜 데이터 단위(PDU)는?", opts: ["프레임(Frame)", "패킷(Packet)", "세그먼트(Segment)", "비트(Bit)"], ans: 2, exp: "4계층은 세그먼트(TCP) 또는 데이터그램(UDP), 3계층은 패킷, 2계층은 프레임입니다." },
    { id: 22, week: 2, q: "OSI 7계층 중 네트워크 계층(3계층)에서 주로 사용하는 논리 주소와 PDU는?", opts: ["MAC 주소 · 프레임", "IP 주소 · 패킷", "포트 번호 · 세그먼트", "도메인 · 비트"], ans: 1, exp: "3계층은 IP 주소 기반 경로 설정을 수행하며 PDU는 패킷입니다." },
    { id: 23, week: 2, q: "송신 측에서 상위 계층 데이터가 하위 계층으로 내려가며 헤더(및 트레일러)가 덧붙는 과정은?", opts: ["캡슐화(Encapsulation)", "역캡슐화(Decapsulation)", "프래그멘테이션", "터널링 해제"], ans: 0, exp: "각 계층의 제어 정보가 더해지는 과정을 캡슐화라고 합니다." },
    { id: 24, week: 2, q: "직접 연결된 서로 다른 장비(예: PC와 스위치, 라우터와 스위치)를 연결할 때 일반적으로 쓰는 케이블은?", opts: ["스트레이트 스루(Straight-through)", "크로스오버(Cross-over)", "동축 케이블", "직렬 콘솔 전용선만"], ans: 0, exp: "서로 다른 유형의 장비 간 연결에는 보통 스트레이트 스루 케이블을 사용합니다." },
    { id: 25, week: 2, q: "IPv4 /26 서브넷 마스크의 10진수 표기와 사용 가능 호스트 수는?", opts: ["255.255.255.192 · 62개", "255.255.255.128 · 126개", "255.255.255.224 · 30개", "255.255.255.240 · 14개"], ans: 0, exp: "/26은 호스트 비트가 6비트이므로 블록 크기는 64, 네트워크·브로드캐스트 제외 62개입니다." },
    { id: 26, week: 2, q: "IPv4 주소 192.168.10.70/27이 속한 네트워크 주소는?", opts: ["192.168.10.0", "192.168.10.64", "192.168.10.96", "192.168.10.128"], ans: 1, exp: "/27의 블록 크기는 32이며 64~95 대역에 속하므로 네트워크 주소는 192.168.10.64입니다." },
    { id: 27, week: 2, q: "192.168.10.64/27 대역의 직접 브로드캐스트 주소는?", opts: ["192.168.10.94", "192.168.10.95", "192.168.10.127", "192.168.10.255"], ans: 1, exp: "64부터 32개 주소(64~95) 중 마지막 주소인 192.168.10.95가 브로드캐스트 주소입니다." },
    { id: 28, week: 2, q: "스위치와 라우터의 기본 역할 차이로 가장 알맞은 것은?", opts: ["스위치는 주로 L2 MAC 기반 LAN 내부 전달, 라우터는 L3 IP 기반 서로 다른 네트워크 간 경로 전달", "스위치는 인터넷 라우팅 테이블을 만든다", "라우터는 MAC 주소 테이블만 본다", "차이가 없다"], ans: 0, exp: "스위치는 같은 브로드캐스트 도메인 내 스위칭, 라우터는 네트워크 간 라우팅을 담당합니다." },
    { id: 29, week: 2, q: "광케이블(Fiber Optic)이 구리선(UTP)에 비해 갖는 장점으로 옳은 것은?", opts: ["전자기 간섭(EMI)에 강하고 장거리 전송에 유리하다", "전파 신호로 데이터를 보낸다", "커넥터 없이 무조건 저렴하다", "도청이 불가능하다"], ans: 0, exp: "빛 신호를 사용하므로 EMI 면역력과 장거리 전송 특성이 뛰어납니다." },
    { id: 30, week: 2, q: "255.255.255.240 서브넷 마스크의 CIDR 표기는?", opts: ["/26", "/27", "/28", "/29"], ans: 2, exp: "240은 11110000(2)이므로 24 + 4 = /28입니다." },
    { id: 31, week: 2, q: "사설 IPv4 주소 대역(RFC 1918)에 속하지 않는 것은?", opts: ["10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "8.8.8.0/24"], ans: 3, exp: "10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16이 대표 사설 IP 대역이며 8.8.8.8은 공인 IP입니다." },
    { id: 32, week: 2, q: "OSI 7계층 중 신뢰성 있는 종단 간 데이터 전달, 흐름 제어, 오류 복구를 담당하는 계층은?", opts: ["물리 계층", "데이터 링크 계층", "전송 계층", "응용 계층"], ans: 2, exp: "전송 계층(4계층)은 TCP/UDP를 통해 세그먼트/데이터그램 전달을 제어합니다." },
    { id: 33, week: 2, q: "IP 주소 192.168.1.100과 서브넷 마스크 255.255.255.192의 네트워크 주소는?", opts: ["192.168.1.0", "192.168.1.64", "192.168.1.128", "192.168.1.192"], ans: 1, exp: "192.168.1.100 AND 255.255.255.192 = 192.168.1.64입니다." },
    { id: 34, week: 2, q: "/30 서브넷에서 할당 가능한 호스트 IP 개수는?", opts: ["1개", "2개", "4개", "6개"], ans: 1, exp: "/30은 총 4개 주소(네트워크 1, 브로드캐스트 1) 중 2개를 호스트에 사용할 수 있습니다." },
    { id: 35, week: 2, q: "UTP 케이블에서 꼬임(Twist)을 주는 주된 이유는?", opts: ["케이블 길이를 줄이기 위해", "전자기 간섭과 인접 쌍 간 크로스토크(누화)를 줄이기 위해", "색상을 구분하기 위해", "전압을 높이기 위해"], ans: 1, exp: "선쌍을 꼬아서 외부 노이즈와 크로스토크 영향을 상쇄합니다." },
    { id: 36, week: 2, q: "MAC 주소는 총 몇 비트(몇 16진수 자리)로 구성되는가?", opts: ["32비트(8자리)", "48비트(12자리)", "64비트(16자리)", "128비트(32자리)"], ans: 1, exp: "이더넷 MAC 주소는 48비트(6바이트, 16진수 12자리)입니다." },
    { id: 37, week: 2, q: "192.168.5.129/25 대역의 첫 번째 사용 가능 호스트 주소는?", opts: ["192.168.5.1", "192.168.5.128", "192.168.5.129", "192.168.5.130"], ans: 2, exp: "/25는 0~127과 128~255로 나뉘며, 128~255 대역의 네트워크 주소는 .128이고 첫 호스트는 .129입니다." },
    { id: 38, week: 2, q: "동일한 물리 스위치라도 논리적으로 분리해 브로드캐스트 도메인을 나누는 기술은?", opts: ["VLAN", "ARP", "DNS", "DHCP"], ans: 0, exp: "VLAN(Virtual LAN)은 스위치 포트를 논리 그룹으로 묶어 브로드캐스트 도메인을 분리합니다." },
    { id: 39, week: 2, q: "OSI 7계층 중 물리 매체로 비트(0, 1) 전기·광·무선 신호를 전송하는 계층은?", opts: ["1계층 물리 계층", "2계층 데이터 링크 계층", "3계층 네트워크 계층", "5계층 세션 계층"], ans: 0, exp: "1계층(Physical Layer)은 비트 스트림의 물리적 신호 전송을 담당합니다." },
    { id: 40, week: 2, q: "255.255.255.252 서브넷 마스크의 CIDR 표기는?", opts: ["/28", "/29", "/30", "/31"], ans: 2, exp: "252는 11111100(2)이므로 24 + 6 = /30입니다." },

    // [3주차: 스위칭·VLAN·802.1Q 트렁킹·STP/RSTP·Packet Tracer 기초] (41~60)
    { id: 41, week: 3, q: "스위치가 MAC 주소 테이블에 목적지 MAC 정보가 없을 때 프레임을 처리하는 동작은?", opts: ["드롭(Drop)", "플러딩(Flooding)", "라우팅(Routing)", "NAT 변환"], ans: 1, exp: "알 수 없는 유니캐스트 프레임은 수신 포트를 제외한 같은 VLAN 포트로 플러딩합니다." },
    { id: 42, week: 3, q: "스위치가 프레임의 출발지 MAC 주소와 수신 포트를 MAC 주소 테이블에 기록하는 과정은?", opts: ["러닝(Learning)", "에이징(Aging)", "필터링(Filtering)", "블로킹(Blocking)"], ans: 0, exp: "수신 프레임의 출발지 MAC 주소를 학습해 테이블에 저장하는 동작이 Learning입니다." },
    { id: 43, week: 3, q: "802.1Q VLAN 트렁킹 프레임에서 삽입되는 태그 길이는?", opts: ["2바이트", "4바이트", "8바이트", "16바이트"], ans: 1, exp: "IEEE 802.1Q 태그는 4바이트(TPID 2바이트 + TCI 2바이트)로 구성됩니다." },
    { id: 44, week: 3, q: "802.1Q 트렁크 링크에서 태그 없이 전송되는 기본 VLAN을 무엇이라 하는가?", opts: ["Native VLAN", "Management VLAN", "Voice VLAN", "Blackhole VLAN"], ans: 0, exp: "기본적으로 VLAN 1이 Native VLAN으로 동작하며 태그 없이 전달됩니다." },
    { id: 45, week: 3, q: "스위치 루프(Loop)를 방지하기 위해 중복 경로 중 일부 포트를 차단 상태로 두는 프로토콜은?", opts: ["STP(Spanning Tree Protocol)", "RIP", "ARP", "TELNET"], ans: 0, exp: "L2 루프와 브로드캐스트 스톰·MAC 테이블 불안정을 막기 위해 STP를 사용합니다." },
    { id: 46, week: 3, q: "STP에서 Root Bridge를 선출할 때 가장 먼저 비교하는 기준은?", opts: ["MAC 주소 오름차순", "Bridge ID(Priority + System ID Extension + MAC) 최솟값", "포트 번호 최솟값", "대역폭 최댓값"], ans: 1, exp: "Bridge ID가 가장 낮은 스위치가 Root Bridge가 되며, 동일할 때 MAC 주소를 비교합니다." },
    { id: 47, week: 3, q: "RSTP(802.1w)가 기존 STP(802.1D)에 비해 갖는 가장 큰 장점은?", opts: ["루프를 허용한다", "토폴로지 변화 시 수렴(Convergence) 속도가 훨씬 빠르다", "VLAN을 지원하지 않는다", "IP 주소를 자동 할당한다"], ans: 1, exp: "RSTP는 포트 역할과 제안/동의(Proposal/Agreement) 메커니즘으로 빠른 수렴을 제공합니다." },
    { id: 48, week: 3, q: "스위치에서 특정 호스트 한 대만 연결하는 포트 모드는?", opts: ["Switchport mode access", "Switchport mode trunk", "IP routing", "Loopback"], ans: 0, exp: "단말 기기 연결용 포트는 access 모드로 설정해 지정된 단일 VLAN에 소속시킵니다." },
    { id: 49, week: 3, q: "여러 VLAN 트래픽을 스위치 간 단일 링크로 실어 보내기 위해 설정하는 모드는?", opts: ["Access 모드", "Trunk 모드", "Passive 모드", "Monitor 모드"], ans: 1, exp: "다수 VLAN 프레임을 태그를 붙여 전달하려면 Trunk 모드를 사용합니다." },
    { id: 50, week: 3, q: "L2 루프가 발생했을 때 나타날 수 있는 현상으로 옳지 않은 것은?", opts: ["브로드캐스트 스톰", "MAC 주소 테이블 엔트리 흔들림", "중복 프레임 수신", "DNS 도메인 만료"], ans: 3, exp: "L2 루프는 브로드캐스트 스톰, 중복 프레임, MAC 테이블 불안정을 유발합니다." },
    { id: 51, week: 3, q: "Cisco IOS에서 스위치 기본 VLAN 1의 Priority 기본값은 보통 얼마인가?", opts: ["32768", "0", "1024", "65535"], ans: 0, exp: "기본 브리지 우선순위 값은 32768(확장 시스템 ID 포함 시 32768 + VLAN ID)입니다." },
    { id: 52, week: 3, q: "Packet Tracer에서 PC와 스위치 간 초기 콘솔 연결에 사용하는 케이블은?", opts: ["Console 케이블", "Crossover 케이블", "광케이블", "SFP 모듈"], ans: 0, exp: "장비 초기 CLI 관리를 위해 Console 포트를 연결합니다." },
    { id: 53, week: 3, q: "Non-root 스위치에서 Root Bridge로 가는 최단 경로(최저 Root Path Cost) 포트는?", opts: ["Root Port", "Blocked Port", "Disabled Port", "Err-disabled Port"], ans: 0, exp: "각 비루트 스위치는 루트 브리지에 도달하는 비용이 가장 낮은 포트를 Root Port로 둡니다." },
    { id: 54, week: 3, q: "MAC 주소 테이블의 기본 Aging Time(미사용 항목 만료 시간)은 일반적으로 몇 초인가?", opts: ["10초", "60초", "300초(5분)", "3600초(1시간)"], ans: 2, exp: "일반적인 스위치 MAC 테이블 기본 에이징 타임은 300초입니다." },
    { id: 55, week: 3, q: "서로 다른 VLAN 간 통신을 가능하게 하려면 무엇이 필요한가?", opts: ["L3 라우터 또는 L3 스위치(SVI·라우터 온 어 스틱)", "더미 허브", "크로스오버 케이블만", "MAC 필터 해제"], ans: 0, exp: "VLAN은 서로 다른 서브넷/브로드캐스트 도메인이므로 L3 라우팅 기능이 필요합니다." },
    { id: 56, week: 3, q: "스위치 전달 방식 중 프레임 전체를 수신해 FCS 오류 검사 후 전달하는 방식은?", opts: ["Store-and-Forward", "Cut-Through", "Fragment-Free", "Half-Duplex"], ans: 0, exp: "Store-and-Forward는 전체 프레임을 받은 뒤 CRC/FCS로 오류 여부를 확인하고 전달합니다." },
    { id: 57, week: 3, q: "Cut-Through 스위칭의 특징으로 알맞은 것은?", opts: ["목적지 MAC 주소만 읽고 바로 전달해 지연이 짧다", "프레임 전체를 디스크에 저장한다", "오류 검사를 가장 엄격히 수행한다", "L3 헤더만 읽는다"], ans: 0, exp: "목적지 MAC 주소를 확인하는 즉시 전달하므로 레이턴시가 낮지만 오류 프레임도 일부 전달될 수 있습니다." },
    { id: 58, week: 3, q: "STP 포트 상태 중 프레임 전달과 MAC 학습을 모두 수행하는 정상 전달 상태는?", opts: ["Forwarding", "Blocking", "Listening", "Disabled"], ans: 0, exp: "Forwarding 상태에서만 사용자 데이터 프레임 전달과 MAC 주소 학습이 이루어집니다." },
    { id: 59, week: 3, q: "802.1Q 트렁크에서 Native VLAN 불일치(Mismatch)가 발생하면 어떤 문제가 생길 수 있는가?", opts: ["VLAN 간 트래픽 섞임이나 연결 경고·보안 이슈가 생길 수 있다", "IPv6가 자동 비활성화된다", "MAC 주소 길이가 64비트로 늘어난다", "DHCP 서버가 삭제된다"], ans: 0, exp: "트렁크 양단의 Native VLAN이 다르면 비태그 프레임 해석이 꼬여 문제가 발생할 수 있습니다." },
    { id: 60, week: 3, q: "Cisco IOS 특권 모드(Privileged EXEC)로 진입하는 명령어는?", opts: ["enable", "configure terminal", "show ip route", "ping"], ans: 0, exp: "사용자 모드(`>`)에서 `enable`을 입력하면 특권 모드(`#`)로 진입합니다." },

    // [4주차: 이더채널·포트 보안·VLAN·STP·EIGRP·OSPF·서브네팅] (61~80)
    { id: 61, week: 4, q: "여러 물리 링크를 하나의 논리적 링크로 묶어 대역폭과 이중화를 제공하는 기술은?", opts: ["이더채널(EtherChannel)", "ARP 스푸핑", "Telnet", "SNMPv1"], ans: 0, exp: "이더채널은 다중 링크를 단일 논리 인터페이스로 묶어 STP 차단으로 인한 낭비를 줄입니다." },
    { id: 62, week: 4, q: "이더채널 협상 프로토콜 중 IEEE 표준 방식은?", opts: ["LACP(802.3ad / 802.1ax)", "PAgP", "VTP", "CDP"], ans: 0, exp: "LACP는 IEEE 표준 프로토콜이며, PAgP는 시스코 독점 프로토콜입니다." },
    { id: 63, week: 4, q: "LACP 모드 조합 중 양쪽 모두 능동적으로 협상을 시작하는 모드는?", opts: ["Active - Active", "Passive - Passive", "On - Passive", "Desirable - Off"], ans: 0, exp: "양쪽 모두 Passive이면 협상을 시작하지 않으며, 최소 한쪽이 Active여야 LACP 협상이 진행됩니다." },
    { id: 64, week: 4, q: "스위치 포트 보안(Port Security)에서 위반 시 '패킷을 조용히 폐기하지만 카운터 증가나 로그 알림은 최소화'하는 모드는?", opts: ["Protect", "Restrict", "Shutdown", "Allow"], ans: 0, exp: "Protect는 위반 트래픽을 폐기만 하고, Restrict는 폐기+로그/카운터 증가, Shutdown은 err-disabled 상태로 전환합니다." },
    { id: 65, week: 4, q: "Port Security 위반 동작 중 포트를 즉시 err-disabled 상태로 비활성화하는 기본 모드는?", opts: ["Shutdown", "Protect", "Restrict", "Transparent"], ans: 0, exp: "기본 위반 모드는 Shutdown으로 포트를 err-disabled 처리합니다." },
    { id: 66, week: 4, q: "OSPF 라우팅 프로토콜에서 모든 비백본 영역(Area)이 반드시 연결되어야 하는 중심 영역은?", opts: ["Area 0(Backbone Area)", "Area 999", "Area 255", "Area 100"], ans: 0, exp: "OSPF 계층 구조에서 다른 영역 간 통신은 백본 영역인 Area 0을 거쳐야 합니다." },
    { id: 67, week: 4, q: "OSPF는 어떤 유형의 라우팅 프로토콜인가?", opts: ["링크 상태(Link-State) 프로토콜", "거리 벡터(Distance-Vector) 프로토콜", "정적 라우팅만 지원", "L2 스위칭 프로토콜"], ans: 0, exp: "OSPF는 링크 상태 광고(LSA)를 교환하고 SPF(Dijkstra) 알고리즘으로 최단 경로를 계산합니다." },
    { id: 68, week: 4, q: "EIGRP가 루프 없는 백업 경로를 빠르게 확보하기 위해 사용하는 알고리즘과 조건은?", opts: ["DUAL 알고리즘과 Feasibility Condition", "Spanning Tree와 BPDU", "ARP와 RARP", "SMTP와 POP3"], ans: 0, exp: "EIGRP는 DUAL(Diffusing Update Algorithm)을 사용하며 Feasible Distance/Reported Distance로 루프 자유 백업 경로를 관리합니다." },
    { id: 69, week: 4, q: "OSPF에서 멀티액세스 네트워크 세그먼트의 LSA 트래픽을 줄이기 위해 선출하는 대표 라우터는?", opts: ["DR(Designated Router)과 BDR", "Root Bridge", "DHCP Relay", "NAT Pool"], ans: 0, exp: "브로드캐스트/멀티액세스 세그먼트에서는 DR과 BDR을 선출해 인접성 형성과 LSA 플러딩을 줄입니다." },
    { id: 70, week: 4, q: "어드미니스트레이티브 디스턴스(AD) 값이 가장 낮아 같은 목적지에 대해 가장 먼저 신뢰되는 경로는?", opts: ["직접 연결(Connected, AD 0)", "RIP(AD 120)", "OSPF(AD 110)", "EIGRP 내부(AD 90)"], ans: 0, exp: "직접 연결 네트워크의 AD는 0으로 가장 낮으며, 정적 경로는 기본 1, EIGRP 내부 90, OSPF 110, RIP 120입니다." },
    { id: 71, week: 4, q: "172.16.20.0/24 네트워크를 4개의 동일 크기 서브넷으로 나누려면 몇 비트를 빌려와야 하는가?", opts: ["1비트", "2비트", "3비트", "4비트"], ans: 1, exp: "2^2 = 4개 서브넷을 만들려면 호스트 비트에서 2비트를 빌려와 /26이 됩니다." },
    { id: 72, week: 4, q: "172.16.20.0/26의 두 번째 서브넷 네트워크 주소는?", opts: ["172.16.20.0", "172.16.20.64", "172.16.20.128", "172.16.20.192"], ans: 1, exp: "/26 블록 크기는 64이므로 첫째 .0, 둘째 .64, 셋째 .128, 넷째 .192입니다." },
    { id: 73, week: 4, q: "동적 학습된 MAC 주소를 스위치 running-config에 고정 항목처럼 남기는 Port Security 옵션은?", opts: ["sticky", "aging static", "vlan access", "cdp enable"], ans: 0, exp: "`switchport port-security mac-address sticky`는 동적 학습 주소를 설정에 반영합니다." },
    { id: 74, week: 4, q: "OSPF가 경로 비용(Cost)을 계산할 때 기본적으로 참조하는 주요 지표는?", opts: ["대역폭(Reference Bandwidth / Interface Bandwidth)", "홉 카운트만", "MAC 주소 크기", "TTL 값"], ans: 0, exp: "OSPF Cost는 기준 대역폭 ÷ 인터페이스 대역폭으로 계산됩니다." },
    { id: 75, week: 4, q: "EIGRP에서 기본 메트릭 계산에 관여하는 K값 조합 중 기본 활성화된 요소는?", opts: ["대역폭(Bandwidth)과 지연(Delay)", "신뢰도와 부하만", "MTU와 TTL만", "IP 주소와 포트"], ans: 0, exp: "기본적으로 K1(Bandwidth)과 K3(Delay)이 활성화되어 메트릭을 산출합니다." },
    { id: 76, week: 4, q: "포트 보안 위반으로 err-disabled가 된 포트를 관리자가 수동 복구할 때 쓰는 명령 흐름은?", opts: ["shutdown 후 no shutdown", "reload 후 format", "clear arp", "show vlan brief"], ans: 0, exp: "해당 인터페이스에서 `shutdown` 후 `no shutdown`을 입력하면 포트를 다시 활성화할 수 있습니다." },
    { id: 77, week: 4, q: "이더채널 구성 시 멤버 포트 간 일치해야 하는 설정이 아닌 것은?", opts: ["속도·이중화·VLAN/트렁크 설정 일치", "동일 스위치 내 멤버십", "호스트 PC의 바탕화면 배경", "동일 이더채널 그룹 번호"], ans: 2, exp: "이더채널 번들 성립을 위해서는 속도, Duplex, VLAN/Trunk 모드 등의 속성이 일치해야 합니다." },
    { id: 78, week: 4, q: "라우팅 테이블에 여러 경로가 있을 때 라우터가 최장 일치(Longest Prefix Match) 원칙을 따르는 이유는?", opts: ["더 구체적인(서브넷 마스크 길이가 긴) 경로를 우선 선택하기 위해", "항상 기본 경로(0.0.0.0/0)를 먼저 쓰기 위해", "랜덤으로 부하분산하기 위해", "IP 주소를 지우기 위해"], ans: 0, exp: "가장 구체적으로 일치하는 프리픽스를 선택해 정확한 경로로 전달합니다." },
    { id: 79, week: 4, q: "10.1.4.130/25 주소가 속한 서브넷의 브로드캐스트 주소는?", opts: ["10.1.4.127", "10.1.4.255", "10.1.5.127", "10.1.4.191"], ans: 1, exp: "/25에서 128~255 대역에 속하므로 브로드캐스트 주소는 10.1.4.255입니다." },
    { id: 80, week: 4, q: "스위치에서 현재 VLAN 할당과 포트 상태를 빠르게 확인할 때 쓰는 명령어는?", opts: ["show vlan brief", "show ip nat translations", "show crypto ipsec sa", "debug ip icmp"], ans: 0, exp: "`show vlan brief`로 VLAN 목록과 할당된 포트를 한눈에 확인할 수 있습니다." },

    // [5주차: ACL·NAT/PAT·GRE over IPsec] (81~100)
    { id: 81, week: 5, q: "Standard ACL 번호 범위로 옳은 것은?", opts: ["1~99 및 1300~1999", "100~199 및 2000~2699", "10~20만", "8000~9000"], ans: 0, exp: "Standard IP ACL은 1~99(표준)와 1300~1999(확장 범위 표준)를 사용합니다." },
    { id: 82, week: 5, q: "Extended ACL 번호 범위로 옳은 것은?", opts: ["100~199 및 2000~2699", "1~99만", "10~50", "500~600"], ans: 0, exp: "Extended IP ACL은 100~199(확장)와 2000~2699(확장 범위 확장)를 사용합니다." },
    { id: 83, week: 5, q: "Standard ACL은 출발지 IP만 검사하므로 일반적으로 어디에 가깝게 배치하는가?", opts: ["목적지(Destination)에 가까운 인터페이스", "출발지 PC 바로 앞만", "콘솔 포트", "루프백만"], ans: 0, exp: "출발지 IP만 조건으로 걸면 중간에 차단할 때 다른 경로까지 막힐 수 있어 목적지 가까이 배치합니다." },
    { id: 84, week: 5, q: "출발지·목적지 IP와 프로토콜·포트까지 세밀하게 필터링하는 Extended ACL은 보통 어디에 가깝게 배치하는가?", opts: ["출발지(Source)에 가까운 인터페이스", "항상 인터넷 게이트웨이 바깥쪽만", "전원 케이블", "DNS 서버 내부"], ans: 0, exp: "불필요한 트래픽이 네트워크 깊숙이 들어오기 전에 출발지 가까이서 걸러내는 것이 효율적입니다." },
    { id: 85, week: 5, q: "ACL 문장 끝에 암묵적으로 존재하는 기본 규칙은?", opts: ["Implicit Deny All(일치하는 항목이 없으면 모두 거부)", "Implicit Permit All", "로그 자동 전송", "IP 주소 자동 변경"], ans: 0, exp: "ACL 마지막에는 명시하지 않아도 모든 트래픽을 거부하는 암묵적 deny 규칙이 있습니다." },
    { id: 86, week: 5, q: "와일드카드 마스크 0.0.0.15에서 '0'과 '1'의 의미는?", opts: ["0은 일치 검사(Match), 1은 무시(Ignore/Don't care)", "0은 무시, 1은 일치 검사", "둘 다 모두 일치", "둘 다 모두 무시"], ans: 0, exp: "서브넷 마스크와 달리 와일드카드 마스크는 0 비트를 정확히 일치시키고 1 비트는 무시합니다." },
    { id: 87, week: 5, q: "다수의 사설 IP 호스트가 소수 또는 단일 공인 IP 주소와 포트 번호 조합으로 외부 통신하는 방식은?", opts: ["PAT(NAT Overload)", "Static 1:1 라우팅", "ARP Proxy", "STP 차단"], ans: 0, exp: "PAT(Port Address Translation, NAT Overload)는 송신 포트 번호를 구분해 여러 사설 IP를 변환합니다." },
    { id: 88, week: 5, q: "내부 사설 IP와 외부 공인 IP를 1:1로 고정 매핑하는 NAT 방식은?", opts: ["Static NAT", "PAT", "Dynamic Pool", "Port Forwarding만"], ans: 0, exp: "Static NAT는 내부 로컬 주소와 외부 글로벌 주소를 일대일로 고정 연결합니다." },
    { id: 89, week: 5, q: "GRE 터널링 프로토콜의 특징으로 가장 알맞은 것은?", opts: ["다양한 프로토콜·멀티캐스트·라우팅 패킷을 캡슐화할 수 있으나 기본 암호화는 없다", "기본적으로 AES-256 암호화를 포함한다", "L1 물리 신호만 보낸다", "DNS 이름 해석만 수행한다"], ans: 0, exp: "GRE 자체는 암호화 기능이 없으므로 기밀성을 위해 IPsec과 함께(GRE over IPsec) 사용합니다." },
    { id: 90, week: 5, q: "GRE over IPsec 구성에서 GRE가 먼저 캡슐화한 패킷을 IPsec이 암호화·무결성 보호하는 이유는?", opts: ["GRE 터널 트래픽의 기밀성·무결성·인증 보장을 위해", "패킷 크기를 무조건 10바이트로 줄이기 위해", "MAC 주소를 없애기 위해", "방화벽을 끄기 위해"], ans: 0, exp: "GRE의 유연한 터널링과 IPsec의 암호화·인증 기능을 결합해 안전한 VPN을 구성합니다." },
    { id: 91, week: 5, q: "IPsec 프로토콜 스위트에서 페이로드 암호화와 무결성·인증을 제공하는 대표 프로토콜은?", opts: ["ESP(Encapsulating Security Payload)", "HTTP", "FTP", "TFTP"], ans: 0, exp: "ESP는 패킷 페이로드(및 전송 모드에서는 헤더 제외 부분)에 암호화와 무결성 검증을 제공합니다." },
    { id: 92, week: 5, q: "IPsec에서 키 교환과 보안 연관(SA) 협상을 자동화하는 프로토콜 계열은?", opts: ["IKE(Internet Key Exchange)", "ARP", "IGMP", "LLDP"], ans: 0, exp: "IKE(IKEv1/IKEv2)는 피어 간 인증과 암호화 키·SA 협상을 수행합니다." },
    { id: 93, week: 5, q: "ACL에서 단일 호스트 192.168.1.10을 지정할 때 `host 192.168.1.10`과 동일한 와일드카드 표기는?", opts: ["192.168.1.10 0.0.0.0", "192.168.1.10 255.255.255.255", "192.168.1.10 0.0.0.255", "any"], ans: 0, exp: "모든 32비트를 정확히 대조하려면 와일드카드 마스크 0.0.0.0을 사용합니다." },
    { id: 94, week: 5, q: "ACL에서 모든 IPv4 주소를 의미하는 키워드는?", opts: ["any (0.0.0.0 255.255.255.255와 동일)", "none", "local", "loopback"], ans: 0, exp: "`any`는 전체 주소 범위를 뜻하며 `0.0.0.0 255.255.255.255`와 같습니다." },
    { id: 95, week: 5, q: "NAT 용어에서 내부 네트워크에 할당된 실제 IP 주소(보통 사설 IP)를 가리키는 용어는?", opts: ["Inside Local", "Outside Global", "Root Cost", "Designated Port"], ans: 0, exp: "Inside Local은 내부 네트워크 관점의 호스트 주소, Inside Global은 외부에서 보이는 내부 호스트의 공인 주소입니다." },
    { id: 96, week: 5, q: "외부 인터넷 상의 원격 서버가 가진 실제 공인 IP 주소를 가리키는 NAT 용어는?", opts: ["Outside Global", "Inside Local", "Native VLAN", "Sticky MAC"], ans: 0, exp: "Outside Global은 외부 네트워크에 존재하는 대상의 글로벌 IP 주소입니다." },
    { id: 97, week: 5, q: "GRE 헤더의 기본 크기는 몇 바이트인가?", opts: ["4바이트", "12바이트", "20바이트", "64바이트"], ans: 0, exp: "기본 GRE 헤더는 4바이트(Flags/Version 2바이트 + Protocol Type 2바이트)입니다." },
    { id: 98, week: 5, q: "ACL 항목은 위에서부터 아래로 순서대로 평가되며, 어떤 조건과 처음 일치할 때의 동작은?", opts: ["첫 매치(First Match) 규칙에 따라 해당 permit/deny를 즉시 적용하고 이후 줄은 건너뛴다", "모든 줄을 끝까지 합산해 다수결로 결정한다", "아래에서 위로 역순 검사한다", "무조건 로그만 남기고 통과시킨다"], ans: 0, exp: "ACL은 위에서부터 순차 검사해 처음 일치하는 규칙을 적용합니다." },
    { id: 99, week: 5, q: "NAT 변환 테이블이 동적으로 만들어지려면 NAT 인터페이스 방향(`ip nat inside` / `ip nat outside`) 설정과 무엇이 함께 필요한가?", opts: ["변환 대상 트래픽을 지정하는 ACL(또는 Pool/인터페이스 overload 설정)", "Telnet 서버 활성화", "FTP 익명 접속", "STP 비활성화"], ans: 0, exp: "일반적으로 변환할 내부 출발지 대역을 ACL로 지정하고 inside/outside 인터페이스를 설정합니다." },
    { id: 100, week: 5, q: "IPsec의 AH(Authentication Header)와 비교해 ESP가 제공하는 주요 차이점은?", opts: ["ESP는 페이로드 암호화를 지원한다", "AH는 데이터 암호화를 지원한다", "ESP는 무결성을 지원하지 않는다", "AH는 네트워크 계층과 무관하다"], ans: 0, exp: "AH는 인증과 무결성을 제공하지만 암호화는 하지 않으며, ESP는 암호화와 인증·무결성을 제공합니다." }
  ];

  let currentWeek = "all";
  let searchQuery = "";
  let allStrengthsExpanded = true;
  let activeQuizQuestions = [];
  let userAnswers = {};

  function loadPosts() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_POSTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      // 무시
    }
    return Array.isArray(window.INITIAL_POSTS) ? [...window.INITIAL_POSTS] : [];
  }

  function savePosts(posts) {
    try {
      localStorage.setItem(STORAGE_KEY_POSTS, JSON.stringify(posts));
    } catch (e) {
      // 무시
    }
  }

  function loadPrologue() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PROLOGUE);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.strengths) && parsed.strengths.length === 3) {
          return parsed;
        }
      }
    } catch (e) {
      // 무시
    }
    return JSON.parse(JSON.stringify(DEFAULT_PROLOGUE));
  }

  function savePrologue(data) {
    try {
      localStorage.setItem(STORAGE_KEY_PROLOGUE, JSON.stringify(data));
    } catch (e) {
      // 무시
    }
  }

  let posts = loadPosts();
  let prologueData = loadPrologue();

  function enableKeyboardActivation(el, handler) {
    if (!el) return;
    el.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handler(event);
      }
    });
  }

  function pickRandomFiveQuestions() {
    const copy = [...QUIZ_BANK_100];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    activeQuizQuestions = copy.slice(0, 5);
    userAnswers = {};
    const resultBox = document.getElementById("quiz-result-box");
    if (resultBox) {
      resultBox.style.display = "none";
      resultBox.textContent = "";
    }
    const scoreEl = document.getElementById("quiz-session-score");
    if (scoreEl) {
      scoreEl.textContent = "최근 5문항 성적: 미채점";
    }
    renderQuiz();
  }

  function renderQuiz() {
    const container = document.getElementById("quiz-questions-container");
    const poolInfo = document.getElementById("quiz-pool-info");
    if (!container) return;

    if (poolInfo) {
      poolInfo.textContent = "문제 은행: 총 " + QUIZ_BANK_100.length + "문항 · 현재 출제: " + activeQuizQuestions.length + "문항";
    }

    container.innerHTML = "";

    activeQuizQuestions.forEach(function (item, idx) {
      const card = document.createElement("div");
      card.className = "quiz-question-card";
      card.setAttribute("data-q-index", String(idx));

      const tag = document.createElement("span");
      tag.className = "quiz-q-tag";
      tag.textContent = item.week + "주차 · 문항 #" + item.id;

      const qText = document.createElement("p");
      qText.className = "quiz-q-text";
      qText.textContent = "Q" + (idx + 1) + ". " + item.q;

      const optsWrap = document.createElement("div");
      optsWrap.className = "quiz-options";

      item.opts.forEach(function (optText, optIdx) {
        const label = document.createElement("label");
        label.className = "quiz-option-label";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "quiz-q-" + idx;
        radio.value = String(optIdx);
        radio.checked = userAnswers[idx] === optIdx;

        radio.addEventListener("change", function () {
          userAnswers[idx] = optIdx;
        });

        const span = document.createElement("span");
        span.textContent = (optIdx + 1) + ") " + optText;

        label.appendChild(radio);
        label.appendChild(span);
        optsWrap.appendChild(label);
      });

      card.appendChild(tag);
      card.appendChild(qText);
      card.appendChild(optsWrap);
      container.appendChild(card);
    });
  }

  function gradeQuiz() {
    if (activeQuizQuestions.length === 0) return;

    let correctCount = 0;
    const cards = document.querySelectorAll(".quiz-question-card");

    activeQuizQuestions.forEach(function (item, idx) {
      const selected = userAnswers[idx];
      const isCorrect = selected === item.ans;
      if (isCorrect) {
        correctCount += 1;
      }

      const card = cards[idx];
      if (!card) return;

      let expBox = card.querySelector(".quiz-explanation");
      if (!expBox) {
        expBox = document.createElement("div");
        expBox.className = "quiz-explanation";
        card.appendChild(expBox);
      }

      const chosenLabel = selected !== undefined ? (selected + 1) + ") " + item.opts[selected] : "미선택";
      const rightLabel = (item.ans + 1) + ") " + item.opts[item.ans];

      expBox.innerHTML =
        "<strong>" + (isCorrect ? "정답!" : "오답") + "</strong> · 내 선택: " +
        chosenLabel + " · 정답: <strong>" + rightLabel + "</strong><br/>해설: " + item.exp;
    });

    const pct = ((correctCount / activeQuizQuestions.length) * 100).toFixed(0);
    const scoreEl = document.getElementById("quiz-session-score");
    if (scoreEl) {
      scoreEl.textContent = "최근 5문항 성적: " + correctCount + " / " + activeQuizQuestions.length + " (" + pct + "%)";
    }

    const resultBox = document.getElementById("quiz-result-box");
    if (resultBox) {
      resultBox.style.display = "block";
      resultBox.textContent =
        "채점 완료: 5문항 중 " + correctCount + "문항 정답 (" + pct + "%). " +
        "다른 조합으로 풀어보려면 '새 랜덤 5문제 출제' 버튼을 눌러 주세요.";
    }
  }

  function resetQuizAnswers() {
    userAnswers = {};
    const radios = document.querySelectorAll('#quiz-questions-container input[type="radio"]');
    radios.forEach(function (r) {
      r.checked = false;
    });
    const exps = document.querySelectorAll(".quiz-explanation");
    exps.forEach(function (e) {
      e.remove();
    });
    const resultBox = document.getElementById("quiz-result-box");
    if (resultBox) {
      resultBox.style.display = "none";
      resultBox.textContent = "";
    }
    const scoreEl = document.getElementById("quiz-session-score");
    if (scoreEl) {
      scoreEl.textContent = "최근 5문항 성적: 미채점";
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

    if (avgEl) {
      const avg = scoreCount > 0 ? (sumAccuracy / scoreCount).toFixed(1) : "0.0";
      avgEl.textContent = avg + "%";
    }
    if (totalQEl) {
      totalQEl.textContent = sumCorrect + " / " + sumTotal;
    }
    if (totalPEl) {
      totalPEl.textContent = posts.length + "건";
    }
  }

  function renderCategories() {
    const listEl = document.getElementById("category-list");
    if (!listEl) return;

    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    posts.forEach(function (post) {
      const w = Number(post.week);
      if (counts[w] !== undefined) {
        counts[w] += 1;
      }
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
      btn.className = "category-btn" + (currentWeek === item.key ? " active" : "");
      btn.setAttribute("data-week", item.key);

      const leftSpan = document.createElement("span");
      leftSpan.textContent = item.label;

      const rightSpan = document.createElement("span");
      rightSpan.textContent = String(item.count);

      btn.appendChild(leftSpan);
      btn.appendChild(rightSpan);

      const selectWeek = function () {
        currentWeek = item.key;
        renderCategories();
        renderPosts();
      };

      btn.addEventListener("click", selectWeek);
      enableKeyboardActivation(btn, selectWeek);

      li.appendChild(btn);
      listEl.appendChild(li);
    });
  }

  function renderStrengths() {
    const section = document.getElementById("prologue-section");
    if (!section) return;

    const existingItems = section.querySelectorAll(".strength-item");
    existingItems.forEach(function (node) {
      node.remove();
    });

    const toggleBtn = document.getElementById("toggle-all-strengths-btn");
    if (toggleBtn) {
      toggleBtn.textContent = allStrengthsExpanded ? "전체 접기 ▲" : "전체 펼치기 ▼";
      toggleBtn.setAttribute("aria-expanded", String(allStrengthsExpanded));
    }

    prologueData.strengths.forEach(function (item) {
      const article = document.createElement("article");
      article.className = "strength-item";

      const headerRow = document.createElement("div");
      headerRow.style.display = "flex";
      headerRow.style.justifyContent = "space-between";
      headerRow.style.alignItems = "center";
      headerRow.style.gap = "8px";

      const h3 = document.createElement("h3");
      h3.className = "strength-title";
      h3.style.margin = "0";
      h3.textContent = item.title;

      const singleToggle = document.createElement("button");
      singleToggle.type = "button";
      singleToggle.className = "btn-secondary";
      singleToggle.textContent = allStrengthsExpanded ? "접기" : "펼치기";

      const bodyWrap = document.createElement("div");
      bodyWrap.style.marginTop = "8px";
      bodyWrap.style.display = allStrengthsExpanded ? "block" : "none";

      const fields = [
        ["상황", item.situation],
        ["행동", item.action],
        ["결과", item.result],
        ["근거", item.evidence]
      ];

      fields.forEach(function (pair) {
        const p = document.createElement("p");
        const strong = document.createElement("strong");
        strong.textContent = pair[0] + ": ";
        p.appendChild(strong);
        p.appendChild(document.createTextNode(pair[1]));
        bodyWrap.appendChild(p);
      });

      const toggleSingle = function () {
        const isOpen = bodyWrap.style.display !== "none";
        bodyWrap.style.display = isOpen ? "none" : "block";
        singleToggle.textContent = isOpen ? "펼치기" : "접기";
      };

      singleToggle.addEventListener("click", toggleSingle);
      enableKeyboardActivation(singleToggle, toggleSingle);

      headerRow.appendChild(h3);
      headerRow.appendChild(singleToggle);
      article.appendChild(headerRow);
      article.appendChild(bodyWrap);
      section.appendChild(article);
    });
  }

  function renderPosts() {
    const container = document.getElementById("posts-container");
    const postsSection = document.getElementById("posts-section");
    if (!container) return;

    const q = searchQuery.trim().toLowerCase();

    const filtered = posts.filter(function (post) {
      const weekMatch = currentWeek === "all" || String(post.week) === String(currentWeek);
      if (!weekMatch) return false;
      if (!q) return true;
      const hay = [
        post.title || "",
        post.summary || "",
        post.topic || "",
        Array.isArray(post.content) ? post.content.join(" ") : (post.content || "")
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    if (postsSection) {
      const countLabel = postsSection.querySelector("p");
      if (countLabel) {
        countLabel.textContent = filtered.length + "개의 글";
      }
    }

    container.innerHTML = "";

    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "post-summary";
      empty.style.marginTop = "12px";
      empty.textContent = "조건에 맞는 학습 기록이 없습니다.";
      container.appendChild(empty);
      return;
    }

    filtered.forEach(function (post) {
      const article = document.createElement("article");
      article.className = "post-card";
      article.setAttribute("data-week", String(post.week));

      const meta = document.createElement("div");
      meta.className = "post-meta";

      const accText =
        post.total && Number(post.total) > 0
          ? " · 성취도 " + post.correct + "/" + post.total + " (" + ((Number(post.correct) / Number(post.total)) * 100).toFixed(1) + "%)"
          : "";

      const leftMeta = document.createElement("span");
      leftMeta.textContent = post.week + "주차 · " + (post.topic || "") + accText;

      const rightMeta = document.createElement("span");
      rightMeta.textContent = post.date || "";

      meta.appendChild(leftMeta);
      meta.appendChild(rightMeta);

      const h3 = document.createElement("h3");
      h3.className = "post-title";
      h3.textContent = post.title;

      const summary = document.createElement("p");
      summary.className = "post-summary";
      summary.textContent = post.summary;

      const detailBox = document.createElement("div");
      detailBox.style.display = "none";
      detailBox.style.marginTop = "10px";
      detailBox.style.paddingTop = "10px";
      detailBox.style.borderTop = "1px solid #e5e7eb";
      detailBox.style.fontSize = "14px";

      const paragraphs = Array.isArray(post.content) ? post.content : [post.content || ""];
      paragraphs.forEach(function (text) {
        if (!text) return;
        const p = document.createElement("p");
        p.style.margin = "0 0 8px 0";
        p.textContent = text;
        detailBox.appendChild(p);
      });

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "btn-secondary";
      toggleBtn.style.marginTop = "10px";
      toggleBtn.textContent = "본문 보기";

      const toggleDetail = function () {
        const open = detailBox.style.display !== "none";
        detailBox.style.display = open ? "none" : "block";
        toggleBtn.textContent = open ? "본문 보기" : "본문 접기";
      };

      toggleBtn.addEventListener("click", toggleDetail);
      enableKeyboardActivation(toggleBtn, toggleDetail);

      article.appendChild(meta);
      article.appendChild(h3);
      article.appendChild(summary);
      article.appendChild(toggleBtn);
      article.appendChild(detailBox);

      container.appendChild(article);
    });
  }

  function handleNewPost(isReview) {
    const weekInput = prompt("주차 번호를 입력하세요 (1~6):", "5");
    if (!weekInput) return;
    const weekNum = parseInt(weekInput, 10);
    if (!Number.isFinite(weekNum) || weekNum < 1 || weekNum > 6) return;

    const titleInput = prompt("글 제목을 입력하세요:", (isReview ? "[복습] " : "[" + weekNum + "주차] ") + "학습 기록");
    if (!titleInput) return;

    const summaryInput = prompt("한 줄 요약을 입력하세요:", "핵심 개념 및 퀴즈 복기 정리");
    if (summaryInput === null) return;

    const contentInput = prompt("본문 내용을 입력하세요:", "");
    if (contentInput === null) return;

    const newPost = {
      id: "post-" + Date.now(),
      week: weekNum,
      date: new Date().toISOString().slice(0, 10),
      topic: isReview ? "복습 기록" : weekNum + "주차 학습",
      title: titleInput.trim(),
      summary: summaryInput.trim(),
      correct: 0,
      total: 0,
      content: contentInput.trim() ? [contentInput.trim()] : []
    };

    posts.unshift(newPost);
    savePosts(posts);
    updateStats();
    renderCategories();
    renderPosts();
  }

  function handleEditPrologue() {
    const firstTitle = prompt("1번 장점 제목을 수정하려면 입력하세요:", prologueData.strengths[0].title);
    if (firstTitle && firstTitle.trim()) {
      prologueData.strengths[0].title = firstTitle.trim();
      savePrologue(prologueData);
      renderStrengths();
    }
  }

  function handleChangePhoto() {
    const img = document.getElementById("profile-img");
    if (!img) return;
    const nextSrc = prompt("프로필 이미지 경로를 입력하세요:", img.getAttribute("src") || "./스크린샷%202026-12-15%20142454.png");
    if (nextSrc && nextSrc.trim()) {
      img.style.display = "";
      img.src = nextSrc.trim();
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    const searchInput = document.getElementById("search-input");
    if (searchInput) {
      searchInput.addEventListener("input", function (e) {
        searchQuery = e.target.value || "";
        renderPosts();
      });
    }

    const toggleAllBtn = document.getElementById("toggle-all-strengths-btn");
    if (toggleAllBtn) {
      const toggleAll = function () {
        allStrengthsExpanded = !allStrengthsExpanded;
        renderStrengths();
      };
      toggleAllBtn.addEventListener("click", toggleAll);
      enableKeyboardActivation(toggleAllBtn, toggleAll);
    }

    const editPrologueBtn = document.getElementById("edit-prologue-btn");
    if (editPrologueBtn) {
      editPrologueBtn.addEventListener("click", handleEditPrologue);
      enableKeyboardActivation(editPrologueBtn, handleEditPrologue);
    }

    const changePhotoBtn = document.getElementById("change-photo-btn");
    if (changePhotoBtn) {
      changePhotoBtn.addEventListener("click", handleChangePhoto);
      enableKeyboardActivation(changePhotoBtn, handleChangePhoto);
    }

    const writePostBtn = document.getElementById("write-post-btn");
    if (writePostBtn) {
      const openWrite = function () {
        handleNewPost(false);
      };
      writePostBtn.addEventListener("click", openWrite);
      enableKeyboardActivation(writePostBtn, openWrite);
    }

    const reviewWriteBtn = document.getElementById("review-write-btn");
    if (reviewWriteBtn) {
      const openReviewWrite = function () {
        handleNewPost(true);
      };
      reviewWriteBtn.addEventListener("click", openReviewWrite);
      enableKeyboardActivation(reviewWriteBtn, openReviewWrite);
    }

    const newRandomQuizBtn = document.getElementById("new-random-quiz-btn");
    if (newRandomQuizBtn) {
      newRandomQuizBtn.addEventListener("click", pickRandomFiveQuestions);
      enableKeyboardActivation(newRandomQuizBtn, pickRandomFiveQuestions);
    }

    const gradeQuizBtn = document.getElementById("grade-quiz-btn");
    if (gradeQuizBtn) {
      gradeQuizBtn.addEventListener("click", gradeQuiz);
      enableKeyboardActivation(gradeQuizBtn, gradeQuiz);
    }

    const resetQuizBtn = document.getElementById("reset-quiz-btn");
    if (resetQuizBtn) {
      resetQuizBtn.addEventListener("click", resetQuizAnswers);
      enableKeyboardActivation(resetQuizBtn, resetQuizAnswers);
    }

    updateStats();
    renderCategories();
    renderStrengths();
    renderPosts();
    pickRandomFiveQuestions();
  });
})();
