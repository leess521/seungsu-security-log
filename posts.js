window.INITIAL_POSTS = [
  {
    id: "week-5",
    week: 5,
    date: "2026-12-15",
    topic: "ACL, NAT와 PAT, GRE over IPsec",
    title: "[5주차] ACL 필터링과 NAT 및 PAT, GRE over IPsec 터널링",
    summary: "Standard 및 Extended ACL과 NAT와 PAT, GRE over IPsec 핵심 개념 및 퀴즈 복기 정리 (30문항 중 24정답)",
    correct: 24,
    total: 30,
    content: [
      "Standard ACL(1~99, 1300~1999)은 출발지 IP 기준으로 필터링하므로 목적지 가까이 배치하고, Extended ACL(100~199, 2000~2699)은 출발지/목적지 IP와 프로토콜, 포트까지 세밀하게 제어하므로 출발지 가까이 배치하는 원칙을 정리했습니다.",
      "Static NAT는 1:1 고정 매핑, Dynamic NAT는 풀(Pool) 기반 동적 매핑, PAT(NAT Overload)는 공인 IP 하나와 포트 번호 조합으로 다수 내부 호스트를 변환하는 구조를 복습했습니다.",
      "GRE 터널은 다양한 프로토콜과 멀티캐스트, 라우팅 패킷을 캡슐화하지만 자체 암호화가 없으므로, IPsec(ESP 등)과 결합한 GRE over IPsec로 기밀성과 무결성을 함께 확보하는 흐름을 정리했습니다.",
      "퀴즈 복기: 30문항 중 24정답(80.0%). 와일드카드 마스크 계산과 NAT 변환 방향(inside/outside source/destination) 구분을 중심으로 오답을 점검했습니다."
    ]
  },
  {
    id: "week-4",
    week: 4,
    date: "2026-12-12",
    topic: "이더채널, 포트 보안, VLAN과 STP, EIGRP와 OSPF, 서브네팅",
    title: "[4주차] 이더채널과 포트 보안, VLAN 및 STP, EIGRP와 OSPF, 서브네팅",
    summary: "이더채널과 포트 보안, VLAN과 STP, EIGRP와 OSPF 라우팅 및 서브네팅 정리 (채점 60문항 중 47정답)",
    correct: 47,
    total: 60,
    content: [
      "이더채널(LACP, PAgP)은 여러 물리 링크를 하나의 논리 링크로 묶어 대역폭과 가용성을 높이며, 포트 보안(Port Security)은 MAC 주소 제한과 위반 동작(Protect, Restrict, Shutdown)으로 무단 접근을 제어합니다.",
      "STP(802.1D)와 RSTP(802.1w)에서 Root Bridge 선출 기준(Bridge ID = Priority + System ID Extension + MAC)과 포트 역할, 상태를 비교 복습했습니다.",
      "EIGRP(DUAL 알고리즘, Feasibility Condition)와 OSPF(링크 상태, Area 0 백본, DR/BDR 선출)의 동작 차이와 IPv4 서브네팅 계산을 함께 정리했습니다.",
      "퀴즈 복기: 60문항 중 47정답(78.3%). 오답 복기 후 재풀이 과정을 통해 약점 문항을 반복 점검했습니다."
    ]
  },
  {
    id: "week-3",
    week: 3,
    date: "2026-12-05",
    topic: "네트워크 스위칭, VLAN, 802.1Q 트렁킹, STP/RSTP 등 Packet Tracer 기초",
    title: "[3주차] 네트워크 스위칭, VLAN, 802.1Q 트렁킹, STP/RSTP 및 Packet Tracer 기초",
    summary: "스위치 전달 방식, Transparent Bridging, VLAN, STP/RSTP 선출 및 Packet Tracer 토폴로지 실습 정리 (20문항 중 17정답)",
    correct: 17,
    total: 20,
    content: [
      "스위치는 MAC 주소 테이블(CAM 테이블)을 학습해 필요한 포트로만 프레임을 전달하며, 미등록 유니캐스트는 플러딩(Flooding)으로 처리됩니다.",
      "VLAN은 브로드캐스트 도메인을 분리하고, 802.1Q 트렁킹은 프레임에 4바이트 태그를 삽입해 여러 VLAN 트래픽을 단일 링크로 전달합니다.",
      "Cisco Packet Tracer 토폴로지 실습으로 스위치 포트 모드(access/trunk), VLAN 할당, 기본 연결성을 직접 확인했습니다.",
      "퀴즈 복기: 20문항 중 17정답(85.0%)."
    ]
  },
  {
    id: "week-2",
    week: 2,
    date: "2026-12-01",
    topic: "OSI 7계층, 캡슐화, 이더넷/케이블, VLAN/광케이블, IPv4 서브네팅",
    title: "[2주차] OSI 7계층, 캡슐화, 이더넷, 케이블, VLAN 및 IPv4 서브네팅",
    summary: "계층별 캡슐화, 이더넷, 케이블 결선, 스위치/라우터/VLAN 및 서브네팅 블록 사이즈 정리 (100문항 중 86정답)",
    correct: 86,
    total: 100,
    content: [
      "OSI 7계층과 TCP/IP 모델의 데이터 단위(Data, Segment, Packet, Frame, Bit)와 송수신 측 캡슐화, 역캡슐화 흐름을 정리했습니다.",
      "이더넷 프레임 구조, UTP 케이블 규격, 배선 표준, 광케이블 특성, 스위치와 라우터의 역할 차이 및 VLAN 기초 개념을 복습했습니다.",
      "IPv4 클래스와 CIDR(/24~/30 등), 서브넷 마스크 및 블록 사이즈 계산으로 네트워크 주소, 브로드캐스트 주소, 사용 가능 호스트 범위를 도출했습니다.",
      "퀴즈 복기: 100문항 중 86정답(86.0%)."
    ]
  },
  {
    id: "week-1",
    week: 1,
    date: "2026-11-30",
    topic: "정보보안 기초, 제로 트러스트, 네트워크, 진법",
    title: "[1주차] 정보보안 3대 요소(CIA), 위험 관리 및 네트워크 기초",
    summary: "정보보안 핵심 원칙(CIA), 위험 관리, 제로 트러스트, 네트워크, 진법 원리 및 86문항 풀이 기록",
    correct: 76,
    total: 86,
    content: [
      "기밀성(Confidentiality), 무결성(Integrity), 가용성(Availability)의 의미와 상호 트레이드오프 관계를 정보보안 기본 원칙으로 정리했습니다.",
      "위험 식별, 평가, 대응(수용, 완화, 전가, 회피) 흐름과 '절대 신뢰하지 않고 항상 검증한다(Never Trust, Always Verify)'는 제로 트러스트 핵심 원칙을 학습했습니다.",
      "2진수, 8진수, 10진수, 16진수 변환 원리와 비트/바이트 단위 계산, 기초 네트워크 개념을 정리했습니다.",
      "퀴즈 복기: 86문항 중 76정답(88.4%)."
    ]
  }
];
