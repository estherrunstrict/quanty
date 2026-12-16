/* Guidance is presentation-only: this page has no order submission path. */
function guideText(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function guideSource(url) {
  try { const u = new URL(url); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; }
}
function renderInvestmentPanels(data) {
  const guide = data.investment_guidance;
  if (!guide) return;
  const app = document.getElementById('app');
  const section = (id, title, note) => {
    const node = document.createElement('section'); node.className = 'guide-section'; node.id = id;
    node.innerHTML = `<div class="guide-heading"><h2>${guideText(title)}</h2><span>${guideText(note)}</span></div>`;
    return node;
  };
  const fmt = v => typeof v === 'number' && Number.isFinite(v) ? v.toFixed(1) + '%' : '미확인';
  const actions = section('actions', '이번 주 운용 메모', '장기 복리 성장 · 큰 손실 제한');
  actions.innerHTML += '<div class="guide-actions">' + (guide.next_actions || []).map((s,i) =>
    `<div class="guide-action"><div class="guide-step">0${i+1} / NEXT ACTION</div><p>${guideText(s)}</p></div>`).join('') + '</div>';
  app.appendChild(actions);
  const watch = section('watch', '회복을 관찰하는 자산', '자동청산 없음 · 다음 결정까지 보유');
  watch.innerHTML += `<div class="guide-watch"><p class="watch-policy">${guideText(guide.residual_decision)}. 회복 수치는 계좌의 현지 통화 평균 원가 기준이며 세금·환율·비용은 별도입니다.</p>` +
    `<div class="guide-table-wrap"><table class="guide-table"><thead><tr><th>자산 / 기존 봇</th><th>실보유</th><th>평가액</th><th>원가 회복까지</th><th>운용 결정</th></tr></thead><tbody>` +
    (guide.watch || []).map(r => `<tr><td>${guideText(r.ticker)}<small>${guideText(r.owner)}</small></td><td>${guideText(r.quantity)}주</td><td>${won(r.value_krw)}</td><td>${fmt(r.recovery_needed_pct)}<small>${r.recovery_needed_pct === 0 ? '현지 통화 원가 도달' : '상승 필요율'}</small></td><td>${guideText(r.decision)}</td></tr>`).join('') +
    `</tbody></table></div>${guide.watch_quality !== 'verified' ? '<p class="guide-footnote">계좌 조회가 미확인입니다. 보유가 없다는 뜻이 아닙니다.</p>' : ''}</div>`;
  app.appendChild(watch);
  const manual = section('manual-guide', '수동 투자 자산의 다음 판단', '현재 비중에서 출발한 제안 · 직접 검토 후 실행');
  manual.innerHTML += `<article class="guide-report" aria-labelledby="manual-report-title">
    <div><h3 id="manual-report-title">Manual 투자전략 보고서</h3>
    <p>보유 5종목의 손익·환율 영향, 유지·축소 조건과 주가·환율 시나리오를 확인하세요.</p>
    <small>작성 2026-10-11 · 계좌 기준 2026-10-10 23:04 KST · 기준일이 고정된 보고서입니다.</small></div>
    <div class="guide-report-links">
      <a href="reports/manual-investment-strategy-2026-10-11.html">투자전략 보고서 보기 →</a>
      <a href="reports/manual-investment-strategy-2026-10-11.pdf" download>PDF 다운로드 · 8페이지</a>
    </div></article>`;
  manual.innerHTML += '<div class="guide-manual">' + (guide.manual || []).map(r =>
    `<article class="guide-card"><div class="guide-card-header"><h3>${guideText(r.ticker)}<small>${guideText(r.name)}</small></h3><div class="guide-weight">${fmt(r.weight_pct)}<small>전체 자산 비중</small></div></div>` +
    `<span class="guide-badge">${guideText(r.direction)}</span><p class="guide-proposal">${guideText(r.proposal)}</p><p class="guide-timing">${guideText(r.timing)}</p>` +
    `<p class="guide-basis">${guideText(r.basis)}${r.source_review_overdue ? ' · 근거 갱신 필요' : ''}</p>` +
    `<div class="guide-source"><a href="${guideText(guideSource(r.source_url))}" target="_blank" rel="noopener noreferrer">공식 자료 ↗</a><span>자료 검토 ${guideText(r.sources_reviewed_at)} · 재검토 ${guideText(r.review_by)}</span></div></article>`).join('') + '</div>' +
    '<p class="guide-footnote">제안은 자동 주문과 연결되지 않습니다. 날짜는 검토 시점이며 매수·매도 가격을 예측하지 않습니다. 공시 전 미래 실적은 미확인입니다.</p>';
  app.appendChild(manual);
  const ops = section('operations', '운영 중인 실행 경로', '실거래 · 관찰 · 페이퍼의 상태를 구분');
  ops.innerHTML += '<div class="guide-operation">' + (guide.operations || []).map(r =>
    `<span data-mode="${guideText(r.mode)}" title="${guideText(r.reason)}">${guideText(r.bot)} · ${r.mode === 'live' ? '조건 확인 후 실행' : r.mode === 'observe' ? '보유·관찰' : '페이퍼'}</span>`).join('') +
    `</div><p class="guide-footnote">자산배분: ${guide.allocation?.status === 'withheld' ? '보류' : '검증된 변경만 적용'} · ${guideText(guide.allocation?.reason)}</p>`;
  app.appendChild(ops);

  const rv = data.risk_verification;
  if (rv) {
    const gr = rv.guardrails || {};
    const ur = rv.unified_risk;
    const ab = rv.ab_verification || {};
    const rvSec = section(
      'risk-verification',
      '위험 통제 · 시스템 검증',
      `배포 ${guideText(rv.rollout_date || '2026-12-16')} · 자동 증액·강제매도 차단 · 회귀 ${guideText(gr.regression_tests_passed || '')}건 통과`
    );
    const pills = [
      gr.no_expand ? '예산 확대 차단 (NO_EXPAND)' : null,
      gr.no_sell_prompts ? '자동 강제매도 없음 (NO_SELL)' : null,
      `레버리지 상한 ${guideText(gr.max_leverage ?? 1.0)}x`,
      `낙폭 회로차단 ${guideText(gr.dd_circuit_breaker || '10/15/20%')}`,
      `킬 상한 ${guideText(gr.kill_cap_pct ?? -20)}% (중단 전용)`,
      `적용 봇 ${(gr.upgraded_bots || []).length}개`,
    ].filter(Boolean);
    let html = '<div class="risk-pills">' + pills.map(p => `<span>${guideText(p)}</span>`).join('') + '</div>';
    if (ur) {
      const kpis = [
        ['투자 / 총노출', `${fmt(ur.invested_pct)} / ${fmt(ur.gross_exposure_pct)}`],
        ['최대 단일 종목', `${guideText(ur.largest_symbol || '-')} · ${fmt(ur.largest_symbol_pct)}`],
        ['상위 2종목 합계', fmt(ur.top_two_pct)],
        ['USD 환율 노출', fmt(ur.usd_exposure_pct)],
        ['레버리지 / 3x', `${fmt(ur.leveraged_pct)} / ${fmt(ur.three_x_pct)}`],
        ['위기 변동성 (ρ=0.8)', `${fmt(ur.crisis_annual_vol_pct)}/yr`],
      ];
      const stresses = [
        ['최대 종목 -50% 충격', `${ur.stress_largest_minus_50_pct > 0 ? '+' : ''}${fmt(ur.stress_largest_minus_50_pct)}`],
        ['상관 위험자산 -30% 충격', `${ur.stress_correlated_minus_30_pct > 0 ? '+' : ''}${fmt(ur.stress_correlated_minus_30_pct)}`],
        ['USD/KRW 환율 -10% 충격', `${ur.stress_fx_minus_10_pct > 0 ? '+' : ''}${fmt(ur.stress_fx_minus_10_pct)}`],
      ];
      const flags = (ur.issues || []).length
        ? '<div class="risk-flags"><strong>권고 점검 항목 (자동매도 없음):</strong> ' +
          ur.issues.map(i => `<span>${guideText(i)}</span>`).join(' · ') + '</div>'
        : '<div class="risk-flags risk-ok"><strong>통합 위험 장부:</strong> 모든 집중도·레버리지 기준 이내</div>';
      html += `<div class="risk-grid">
        <article class="risk-card">
          <h3>통합 위험 장부 <small>수동 + 잔여 + 실거래 봇 합산 · 기준 ${guideText(ur.as_of || rv.verified_at || '미확인')}</small></h3>
          <div class="risk-kpis">${kpis.map(([k, v]) => `<div><small>${guideText(k)}</small><strong>${guideText(v)}</strong></div>`).join('')}</div>
          <div class="risk-stress">${stresses.map(([k, v]) => `<div><span>${guideText(k)}</span><strong>${guideText(v)}</strong></div>`).join('')}</div>
          ${flags}
        </article>
      </div>`;
    }
    if ((ab.rows || []).length) {
      html += `<div class="risk-ab">
        <h3>전략별 A/B 백테스트 검증 <small>${guideText(ab.reviewed_at || '')} · ${guideText(ab.status || 'research_only')} (실전 승격 근거 아님)</small></h3>
        <div class="guide-table-wrap"><table class="guide-table">
          <thead><tr><th>전략</th><th>검증 스펙</th><th>구간</th><th>핵심 결과</th><th>2x 비용</th><th>운용 판단</th></tr></thead>
          <tbody>${ab.rows.map(r => `<tr>
            <td><strong>${guideText(r.bot)}</strong></td>
            <td>${guideText(r.spec)}</td>
            <td>${guideText(r.window)}</td>
            <td>${guideText(r.headline)}</td>
            <td>${guideText(r.cost_2x)}</td>
            <td>${guideText(r.verdict)}</td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>`;
    }
    html += '<p class="guide-footnote">위험 통제 패널은 읽기 전용 검증 정보이며 자동 주문을 실행하지 않습니다. 백테스트 수치는 연구 참고치이며 미래 수익을 보장하지 않습니다.</p>';
    rvSec.innerHTML += html;
    app.appendChild(rvSec);
  }
}
