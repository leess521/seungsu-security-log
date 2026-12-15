window.ARCHIVE_POSTS = [
  {
    id: 1,
    title: "4주차 핵심 정리 · 이더채널, 포트 보안, VLAN/STP, OSPF",
    category: "4주차 네트워크",
    date: "2026-12-15",
    content:
      "1) 이더채널: PAgP(desirable+auto / desirable+desirable)와 LACP(active+active / active+passive) 협상 조건.\n" +
      "2) 포트 보안: Shutdown(err-disabled, 복구 시 shutdown → no shutdown), Restrict(폐기·로그·카운터), Protect(무음 폐기), sticky MAC.\n" +
      "3) VLAN·트렁킹·STP: VLAN 간 L3 라우팅 필요, 802.1Q 네이티브 VLAN은 태그 없이 전송, 루트 브리지 선출 시 우선순위 다음 낮은 MAC.\n" +
      "4) OSPF: Router-ID 변경 후 clear ip ospf process로 인접 관계 및 LSDB 재구성.",
    image: ""
  },
  {
    id: 2,
    title: "5주차 핵심 정리 · Standard/Extended ACL, NAT/PAT, GRE over IPsec",
    category: "5주차 네트워크",
    date: "2026-12-15",
    content:
      "1) ACL: Standard(출발지 IP 기준, 목적지 측 out 배치 권장), Extended(프로토콜·포트 제어), 단일 호스트 0.0.0.0, 끝부분 묵시적 거부(deny any).\n" +
      "2) NAT/PAT: Static NAT(1:1 고정 매핑), PAT(공인 IP 공유 + 출발지 포트 구분), Inside Local / Outside Global 개념.\n" +
      "3) GRE over IPsec: GRE 캡슐화 + IPsec 암호화·인증·무결성 보호 결합.",
    image: ""
  }
];
