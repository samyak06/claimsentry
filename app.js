const defaultClaims = [
  { id:"CS-10482", name:"Morgan Lewis", member:"M-78142", provider:"Northstar Medical", amount:18420, risk:91, status:"High", date:"2026-12-28", type:"Duplicate billing", state:"open" },
  { id:"CS-10479", name:"Priya Shah", member:"M-44308", provider:"Valley Orthopedics", amount:7650, risk:84, status:"High", date:"2026-12-28", type:"Unbundling", state:"open" },
  { id:"CS-10471", name:"Daniel Brooks", member:"M-90214", provider:"Metro Imaging", amount:4125, risk:72, status:"Medium", date:"2026-12-27", type:"Provider anomaly", state:"review" },
  { id:"CS-10466", name:"Elena Garcia", member:"M-11873", provider:"Coastal Health", amount:29380, risk:68, status:"Medium", date:"2026-12-27", type:"Repeated services", state:"open" },
  { id:"CS-10458", name:"Marcus Hill", member:"M-65091", provider:"Summit Pharmacy", amount:1480, risk:43, status:"Low", date:"2026-12-26", type:"Quantity variance", state:"closed" },
  { id:"CS-10451", name:"Nora Bennett", member:"M-33820", provider:"Harbor Surgical", amount:22890, risk:88, status:"High", date:"2026-12-26", type:"Procedure mismatch", state:"review" },
  { id:"CS-10444", name:"James Patel", member:"M-77206", provider:"Metro Imaging", amount:3200, risk:36, status:"Low", date:"2026-12-25", type:"Out-of-network", state:"closed" },
  { id:"CS-10439", name:"Sofia Martin", member:"M-51964", provider:"Northstar Medical", amount:6890, risk:79, status:"High", date:"2026-12-24", type:"Duplicate billing", state:"open" }
];

let claims = JSON.parse(localStorage.getItem("claimsentry-claims")||"null") || defaultClaims;
const investigations = JSON.parse(localStorage.getItem("claimsentry-investigations")||"null") || [
  { id:"INV-220", claim:"CS-10482", title:"Duplicate claim pattern", owner:"Alex Rivera", status:"In progress", risk:"Critical", updated:"Today" },
  { id:"INV-219", claim:"CS-10479", title:"Unbundled procedure review", owner:"Taylor Kim", status:"In review", risk:"High", updated:"Today" },
  { id:"INV-218", claim:"CS-10471", title:"Provider frequency anomaly", owner:"Alex Rivera", status:"Open", risk:"Medium", updated:"Yesterday" },
  { id:"INV-217", claim:"CS-10466", title:"Repeated service validation", owner:"Morgan Lee", status:"In progress", risk:"High", updated:"Dec 27" }
];

const policies = JSON.parse(localStorage.getItem("claimsentry-policies")||"null") || [
  ["Duplicate claim detection","Flags claims submitted within 30 days with matching procedure, provider and member identifiers.","Active","v4.2"],
  ["Procedure unbundling","Detects related procedures billed separately when a combined code is available.","Active","v3.8"],
  ["Provider frequency limits","Compares procedure volume against peer and specialty baselines.","Active","v2.9"],
  ["Out-of-network variance","Identifies reimbursement variance outside contracted network thresholds.","Active","v5.1"],
  ["Pharmacy quantity review","Checks dosage and quantity against clinical and plan limits.","Review","v1.6"]
];

const pageContent = document.getElementById("pageContent");
const toast = document.getElementById("toast");
let currentPage = "overview";
let claimFilter = "all";
let riskFilter = "all";
let claimQuery = "";

const money = value => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(value);
const escapeHtml = value => String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(()=>toast.classList.remove("show"),2400);
}

function heading(title, subtitle, actions="") {
  return `<section class="page-heading"><div><div class="eyebrow">ClaimSentry intelligence</div><h1>${title}</h1><p>${subtitle}</p></div><div class="heading-actions">${actions}</div></section>`;
}

function metric(label,value,icon,foot,trend="") {
  return `<article class="card metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div><div class="metric-value">${value}</div><div class="metric-foot">${trend}${foot}</div></article>`;
}

function tableRows(items) {
  return items.map(c=>`<tr>
    <td><span class="claim-id">${c.id}</span></td>
    <td><div class="person"><strong>${c.name}</strong><span>${c.member}</span></div></td>
    <td>${c.provider}</td>
    <td>${c.type}</td>
    <td><strong>${money(c.amount)}</strong></td>
    <td><span class="badge ${c.status.toLowerCase()}">${c.risk} · ${c.status}</span></td>
    <td><span class="badge ${c.state}">${c.state}</span></td>
    <td><button class="link-button" data-action="claim" data-id="${c.id}">Review</button></td>
  </tr>`).join("");
}

function claimTable(items=claims) {
  return `<div class="card content-card"><div class="card-title-row"><div><h2>Claims requiring review</h2><p>Sorted by model risk score</p></div><button class="btn small" data-action="export">Export CSV</button></div>
  <div class="table-wrap"><table><thead><tr><th>Claim</th><th>Member</th><th>Provider</th><th>Signal</th><th>Amount</th><th>Risk</th><th>Status</th><th></th></tr></thead><tbody>${tableRows(items)}</tbody></table></div>
  ${items.length ? `<div class="pagination"><span>Showing ${items.length} of ${items.length} records</span><span>Page 1 of 1</span></div>` : `<div class="empty-state"><strong>No claims match these filters</strong>Adjust your search or status filter.</div>`}</div>`;
}

function renderOverview() {
  return heading("Overview","A real-time view of claim risk, investigation volume and network anomalies.",
    `<button class="btn" data-action="date">Last 30 days ▾</button><button class="btn primary" data-action="investigate">+ New investigation</button>`) +
    `<div class="metric-grid">
      ${metric("Open claims","148","▤","<span class=\"up\">↑ 12</span> vs. prior period")}
      ${metric("Potential exposure","$286K","$","<span class=\"down\">↑ 8.4%</span> requires review")}
      ${metric("High-risk claims","23","!","<span class=\"up\">↓ 5</span> from last week")}
      ${metric("Avg. review time","3.2h","◷","<span class=\"up\">↓ 18%</span> faster")}
    </div>
    <div class="grid-2">
      <section class="card content-card"><div class="card-title-row"><div><h2>Risk signals over time</h2><p>Daily claims routed for investigation</p></div><span class="badge neutral">Synthetic demo</span></div>
        <div class="chart">${[42,58,48,72,66,88,76].map((h,i)=>`<div class="bar-column"><div class="bar ${i===5?"":"secondary"}" style="height:${h}%"></div><span class="bar-label">${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i]}</span></div>`).join("")}</div>
        <div class="legend"><span><i></i>Flagged claims</span><span><i class="gray"></i>Reviewed claims</span></div>
      </section>
      <section class="card content-card"><div class="card-title-row"><div><h2>Top risk drivers</h2><p>Share of high-risk claims</p></div><button class="link-button" data-page="analytics">View analytics</button></div>
        <div class="risk-list">
          ${[["Duplicate billing",91,"42 claims"],["Unbundled procedures",84,"29 claims"],["Provider anomaly",72,"18 claims"],["Repeated services",68,"14 claims"]].map(([n,s,c])=>`<div class="risk-row"><div class="risk-score ${s>80?"high":s>60?"medium":"low"}">${s}</div><div class="risk-copy"><strong>${n}</strong><span>${c}</span><div class="progress"><span style="width:${s}%"></span></div></div><strong>${s}%</strong></div>`).join("")}
        </div>
      </section>
    </div>
    ${claimTable(claims.slice(0,5))}`;
}

function renderClaims() {
  return heading("Claims queue","Review, prioritize and disposition claims using synthetic risk signals.",
    `<button class="btn" data-action="export">Export CSV</button><button class="btn primary" data-action="investigate">+ New investigation</button>`) +
    `<section class="card content-card"><div class="filters">
      <div class="search-field"><input id="claimSearch" value="${escapeHtml(claimQuery)}" placeholder="Search claim, member or provider"></div>
      <div class="field"><label for="claimStatus">Status</label><select id="claimStatus"><option value="all">All statuses</option><option value="open">Open</option><option value="review">In review</option><option value="closed">Closed</option></select></div>
      <div class="field"><label for="claimRisk">Risk</label><select id="claimRisk"><option value="all">All risk levels</option><option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option></select></div>
    </div>${claimTable(filterClaims())}</section>`;
}

function filterClaims() {
  const q=claimQuery.toLowerCase();
  return claims.filter(c=>(claimFilter==="all"||c.state===claimFilter)&&(riskFilter==="all"||c.status===riskFilter)&&(!q||[c.id,c.name,c.member,c.provider,c.type].some(v=>v.toLowerCase().includes(q))));
}

function renderInvestigations() {
  return heading("Investigations","Coordinate evidence, ownership and disposition across active reviews.",
    `<button class="btn primary" data-action="investigate">+ New investigation</button>`) +
    `<section class="card content-card"><div class="card-title-row"><div><h2>Active investigations</h2><p>4 investigations across 4 claim patterns</p></div><span class="badge active">Live</span></div>
    <div class="table-wrap"><table><thead><tr><th>ID</th><th>Claim</th><th>Investigation</th><th>Owner</th><th>Risk</th><th>Status</th><th>Updated</th><th></th></tr></thead><tbody>
    ${investigations.map(i=>`<tr><td class="claim-id">${i.id}</td><td>${i.claim}</td><td><strong>${i.title}</strong></td><td>${i.owner}</td><td><span class="badge ${i.risk.toLowerCase()}">${i.risk}</span></td><td><span class="badge ${i.status==="Open"?"open":"review"}">${i.status}</span></td><td>${i.updated}</td><td><button class="link-button" data-action="investigation" data-id="${i.id}">Open</button></td></tr>`).join("")}
    </tbody></table></div></section>
    <div class="grid-2"><section class="card content-card"><div class="card-title-row"><div><h2>Workflow health</h2><p>Current investigation throughput</p></div></div><div class="kpi-strip"><div class="kpi"><label>Open</label><strong>12</strong></div><div class="kpi"><label>Completed</label><strong>34</strong></div><div class="kpi"><label>SLA met</label><strong>94%</strong></div></div></section>
    <section class="card content-card"><div class="card-title-row"><div><h2>Recent activity</h2><p>Latest team updates</p></div></div><div class="timeline">${[["Evidence attached","Alex linked 3 supporting documents","12 min ago"],["Risk reassessed","Taylor increased provider risk to 84","38 min ago"],["Review assigned","Morgan Lee assigned CS-10471","2h ago"]].map(([a,b,c])=>`<div class="timeline-item"><div class="timeline-dot">✓</div><div><strong>${a}</strong><p>${b}</p><time>${c}</time></div></div>`).join("")}</div></section></div>`;
}

function renderDuplicates() {
  const duplicates = claims.filter(c=>c.type==="Duplicate billing");
  return heading("Duplicate finder","Identify exact matches and near-duplicate claims across providers and members.",
    `<button class="btn primary" data-action="scan">Run duplicate scan</button>`) +
    `<div class="metric-grid">${metric("Potential duplicates","17","⧉","<span class=\"up\">↓ 3</span> from last scan")}${metric("Matched amount","$42.8K","$","Across 17 synthetic claims")}${metric("Confirmed duplicates","6","✓","<span class=\"up\">82%</span> confidence")}${metric("Last scan","14 min","◷","Completed automatically")}</div>
    <section class="card content-card"><div class="card-title-row"><div><h2>Duplicate candidates</h2><p>Exact and fuzzy match results</p></div><span class="badge neutral">Similarity ≥ 85%</span></div><div class="table-wrap"><table><thead><tr><th>Primary claim</th><th>Candidate</th><th>Member</th><th>Provider</th><th>Amount</th><th>Similarity</th><th></th></tr></thead><tbody>
    ${duplicates.map((c,i)=>`<tr><td class="claim-id">${c.id}</td><td>${i?"CS-10431":"CS-10430"}</td><td>${c.name}</td><td>${c.provider}</td><td>${money(c.amount)}</td><td><span class="badge high">${92-i*4}%</span></td><td><button class="link-button" data-action="claim" data-id="${c.id}">Compare</button></td></tr>`).join("")}</tbody></table></div></section>`;
}

function renderNetwork() {
  return heading("Evidence graph","Explore relationships among claims, providers, members and supporting evidence.",
    `<button class="btn" data-action="resetGraph">Reset view</button><button class="btn primary" data-action="exportGraph">Export graph</button>`) +
    `<section class="card content-card"><div class="card-title-row"><div><h2>CS-10482 relationship network</h2><p>Click nodes to inspect synthetic evidence</p></div><span class="badge high">High-risk cluster</span></div>
    <div class="graph">
      <div class="graph-line" style="left:180px;top:190px;width:170px"></div><div class="graph-line" style="left:300px;top:190px;width:150px;transform:rotate(-32deg)"></div><div class="graph-line" style="left:300px;top:190px;width:150px;transform:rotate(32deg)"></div><div class="graph-line" style="left:450px;top:134px;width:190px;transform:rotate(25deg)"></div>
      <button class="graph-node risk" style="left:60px;top:158px" data-action="node" data-label="Claim CS-10482"><span class="node-icon">▤</span><strong>Claim CS-10482</strong>$18,420</button>
      <button class="graph-node" style="left:240px;top:158px" data-action="node" data-label="Morgan Lewis"><span class="node-icon">●</span><strong>Morgan Lewis</strong>Member</button>
      <button class="graph-node risk" style="left:420px;top:98px" data-action="node" data-label="Northstar Medical"><span class="node-icon">✚</span><strong>Northstar Medical</strong>Provider</button>
      <button class="graph-node" style="left:420px;top:236px" data-action="node" data-label="Duplicate claim"><span class="node-icon">⧉</span><strong>Duplicate claim</strong>Evidence</button>
      <button class="graph-node" style="left:610px;top:158px" data-action="node" data-label="Billing record"><span class="node-icon">▧</span><strong>Billing record</strong>Evidence</button>
    </div></section>`;
}

function renderAgents() {
  return heading("Agent workspace","Monitor and configure the synthetic claims intelligence agents.",
    `<button class="btn primary" data-action="runAll">Run all agents</button>`) +
    `<div class="grid-3">${[
      ["Duplicate detector","Compares claim identifiers, procedures and timing to find duplicate submissions.","Last run 14 min ago"],
      ["Provider anomaly agent","Benchmarks provider billing volume and code mix against specialty peers.","Last run 22 min ago"],
      ["Policy interpreter","Maps claims to plan rules and summarizes applicable policy requirements.","Last run 31 min ago"],
      ["Evidence summarizer","Condenses documents and notes into investigation-ready summaries.","Last run 45 min ago"],
      ["Risk scorer","Combines behavioral, network and clinical signals into explainable scores.","Last run 8 min ago"],
      ["Disposition assistant","Drafts consistent next steps for reviewer approval.","Ready"]
    ].map(([n,d,t])=>`<article class="card agent-card"><div class="agent-status"><span class="live-dot"></span>Operational</div><h3>${n}</h3><p>${d}</p><div class="card-title-row"><p>${t}</p><button class="btn small" data-action="runAgent" data-agent="${n}">Run</button></div></article>`).join("")}</div>`;
}

function renderPolicies() {
  return heading("Policy library","Review the synthetic rules that drive ClaimSentry risk signals.",
    `<button class=\"btn\" data-action=\"policyFilter\">Filter</button><button class=\"btn primary\" data-action=\"policyAdd\">+ Add policy</button>`) +
    `<section class="card content-card"><div class="card-title-row"><div><h2>Active policy rules</h2><p>Rules are for demonstration purposes only</p></div><span class="badge neutral">${policies.length} policies</span></div>
    ${policies.map(([n,d,s,v])=>`<div class="policy-row"><div class="report-icon">▧</div><div><strong>${n}</strong><span>${d}</span></div><span class="badge ${s==="Active"?"active":"review"}">${s}</span><span class="badge neutral">${v}</span><button class="link-button" data-action="policy" data-name="${n}">View</button></div>`).join("")}</section>`;
}

function renderAnalytics() {
  return heading("Analytics","Understand claim volume, exposure and model performance across the synthetic portfolio.",
    `<button class="btn" data-action="date">Last 30 days ▾</button><button class="btn primary" data-action="export">Export report</button>`) +
    `<div class="metric-grid">${metric("Claims processed","12,480","▤","<span class=\"up\">↑ 9.2%</span> volume")}${metric("Risk precision","91.4%","✓","<span class=\"up\">↑ 2.1 pts</span>")}${metric("False positives","8.6%","!","<span class=\"up\">↓ 1.4 pts</span>")}${metric("Recovered exposure","$418K","$","<span class=\"up\">↑ 14%</span>")}</div>
    <div class="grid-2"><section class="card content-card"><div class="card-title-row"><div><h2>Claim volume by signal</h2><p>Daily routed claims</p></div></div><div class="chart">${[35,52,44,67,59,83,74].map((h,i)=>`<div class="bar-column"><div class="bar" style="height:${h}%"></div><span class="bar-label">${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i]}</span></div>`).join("")}</div></section>
    <section class="card content-card"><div class="card-title-row"><div><h2>Model performance</h2><p>Validation on synthetic labeled claims</p></div></div><div class="risk-list">${[["Precision","91.4%",91],["Recall","87.8%",88],["Specificity","94.2%",94],["Calibration","89.6%",90]].map(([n,v,p])=>`<div class="risk-row"><div class="risk-score low">${p}</div><div class="risk-copy"><strong>${n}</strong><div class="progress"><span style="width:${p}%"></span></div></div><strong>${v}</strong></div>`).join("")}</div></section></div>`;
}

function renderReports() {
  const reports=[
    ["Monthly fraud risk summary","Portfolio-level risk trends, top signals and exposure.","December 2026","PDF"],
    ["Investigation productivity","Review throughput, owner workload and SLA performance.","December 2026","CSV"],
    ["Provider anomaly report","Providers with statistically significant billing variance.","Week 52","PDF"],
    ["Model validation report","Precision, recall and calibration on synthetic test data.","Q4 2026","PDF"]
  ];
  return heading("Reports","Generate and download audit-ready synthetic reporting packages.",
    `<button class="btn primary" data-action="reportCreate">+ Create report</button>`) +
    `<div class="grid-2">${reports.map(([n,d,p,t])=>`<article class="card report-card"><div class="report-icon">▨</div><div><h3>${n}</h3><p>${d}</p><p>${p} · ${t}</p></div><button class="btn small" data-action="download" data-name="${n}">Download</button></article>`).join("")}</div>`;
}

function renderBilling() {
  const unusual=claims.filter(c=>c.amount>=15000||c.risk>=80);
  return heading("Billing anomaly detection","Objective checks for unusual amounts, repeated providers and overlapping billing patterns.",
    `<button class="btn primary" data-action="runBilling">Run anomaly checks</button>`) +
    `<div class="metric-grid">${metric("High amount flags",String(unusual.length),"!","Synthetic threshold: $15,000+")}${metric("Repeated provider patterns","2","⧉","Within the current demo dataset")}${metric("Missing documents","3","▧","Human review recommended")}${metric("Rule checks","9","✓","Deterministic and explainable")}</div>
    ${claimTable(unusual)}
    <section class="card content-card"><div class="card-title-row"><div><h2>Detected anomaly rules</h2><p>Rules are objective checks, not fraud conclusions</p></div></div>
    ${[["Unusually high billing","Amounts at or above $15,000","Flagged"],["Exact duplicate","Same member, provider and procedure","Flagged"],["Near duplicate","High invoice similarity","Review"],["Missing document","Required supporting evidence absent","Review"]].map(([n,d,s])=>`<div class="policy-row"><div class="report-icon">⌁</div><div><strong>${n}</strong><span>${d}</span></div><span class="badge ${s==="Flagged"?"high":"review"}">${s}</span></div>`).join("")}</section>`;
}

function renderChatbot() {
  return heading("AI investigation assistant","Ask about the synthetic claims, policies and investigation workflow.",
    `<span class="badge neutral">Deterministic demo · No live LLM</span>`) +
    `<section class="card content-card"><div id="chatMessages" class="chat-messages"><div class="chat-message assistant">Hello. I can explain duplicate warnings, claim risk factors, policy references and next investigation steps using the local demo data.</div></div>
    <form id="chatForm" class="chat-form"><input id="chatInput" aria-label="Chat message" placeholder="Ask about CS-10482 or duplicate warnings"><button class="btn primary" type="submit">Send</button></form></section>`;
}

function renderNotifications() {
  return heading("Notifications","Updates for assignments, evidence, policy changes and investigation activity.",
    `<button class="btn" data-action="clearNotifications">Mark all read</button>`) +
    `<section class="card content-card">${[
      ["High-risk claim assigned","CS-10482 requires human investigation review.","Just now","High"],
      ["Evidence uploaded","Invoice comparison was attached to INV-220.","12 min ago","Review"],
      ["Agent run completed","Duplicate and anomaly agent finished 8 checks.","38 min ago","Neutral"],
      ["Policy updated","Duplicate claim detection rule v4.2 is active.","Yesterday","Neutral"]
    ].map(([n,d,t,s])=>`<div class="policy-row"><div class="report-icon">♧</div><div><strong>${n}</strong><span>${d}</span></div><span class="badge ${s.toLowerCase()}">${t}</span><button class="link-button" data-action="notificationRead">Mark read</button></div>`).join("")}</section>`;
}

function renderSettings() {
  const session={name:"Alex Rivera",role:"Administrator",demo:true};
  return heading("Profile & settings","Manage your demo identity and local demonstration workspace.",
    `<button class="btn danger" data-action="logout">Sign out</button>`) +
    `<div class="grid-2"><section class="card content-card"><div class="card-title-row"><div><h2>Profile</h2><p>Local demonstration account</p></div></div><div class="form-grid"><div class="field wide"><label>Full name</label><input value="${escapeHtml(session.name)}" id="settingName"></div><div class="field wide"><label>Email</label><input value="${escapeHtml(session.email||"demo@claimsentry.local")}" disabled></div><div class="field wide"><label>Role</label><input value="${escapeHtml(session.role)}" disabled></div></div><div style="margin-top:16px"><button class="btn primary" data-action="saveProfile">Save profile</button></div></section>
    <section class="card content-card"><div class="card-title-row"><div><h2>Demo workspace</h2><p>Local UI only</p></div></div><div class="detail-item"><label>Authentication</label><strong>Demo screen — not connected to a real identity provider</strong></div><p style="color:#677287;font-size:11px">No credentials are sent or stored by this application.</p></section></div>`;
}

function render(page) {
  const renderers={overview:renderOverview,claims:renderClaims,investigations:renderInvestigations,duplicates:renderDuplicates,billing:renderBilling,network:renderNetwork,agents:renderAgents,chatbot:renderChatbot,policies:renderPolicies,analytics:renderAnalytics,reports:renderReports,notifications:renderNotifications,settings:renderSettings};
  currentPage=page;
  pageContent.innerHTML=(renderers[page]||renderers.overview)();
  document.querySelectorAll(".nav-item").forEach(el=>el.classList.toggle("active",el.dataset.page===page));
  document.getElementById("crumb").textContent={overview:"Overview",claims:"Claims queue",investigations:"Investigations",duplicates:"Duplicate finder",billing:"Billing anomaly detection",network:"Evidence graph",agents:"Agent workspace",chatbot:"AI investigation assistant",policies:"Policy library",analytics:"Analytics",reports:"Reports",notifications:"Notifications",settings:"Profile & settings"}[page];
  document.title=`ClaimSentry — ${document.getElementById("crumb").textContent}`;
  document.getElementById("sidebar").classList.remove("open");
  bindDynamic();
}

function bindDynamic() {
  const search=document.getElementById("claimSearch");
  const status=document.getElementById("claimStatus");
  const risk=document.getElementById("claimRisk");
  if(search) search.addEventListener("input",e=>{claimQuery=e.target.value; rerenderClaimsTable();});
  if(status) {status.value=claimFilter; status.addEventListener("change",e=>{claimFilter=e.target.value; rerenderClaimsTable();});}
  if(risk) {risk.value=riskFilter; risk.addEventListener("change",e=>{riskFilter=e.target.value;rerenderClaimsTable();});}
  const chat=document.getElementById("chatForm");
  if(chat) chat.addEventListener("submit",e=>{e.preventDefault();chatSubmit();});
}

function chatSubmit(){
  const input=document.getElementById("chatInput");
  const messages=document.getElementById("chatMessages");
  const text=input.value.trim();if(!text)return;
  const mine=document.createElement("div");mine.className="chat-message user";mine.textContent=text;messages.appendChild(mine);
  input.value="";
  const lower=text.toLowerCase();
  let answer;
  if(lower.includes("cs-10482")||lower.includes("duplicate")){
    answer="Demo response: CS-10482 has a duplicate-billing signal (risk 91). This UI does not use a live AI model.";
  }else if(lower.includes("policy")||lower.includes("coverage")){
    answer="The active Duplicate claim detection policy v4.2 is available in the Policy Library. It identifies matching claim identifiers submitted within 30 days. No external policy document is indexed.";
  }else if(lower.includes("next")||lower.includes("step")){
    answer="Recommended next step: open CS-10482, review the billing history and attached evidence, then request supporting documents or escalate for human investigation.";
  }else{
    answer="I can explain synthetic claim flags, duplicate warnings, policy references and next investigation steps. Ask about a claim ID such as CS-10482.";
  }
  const reply=document.createElement("div");reply.className="chat-message assistant";reply.textContent=answer;messages.appendChild(reply);messages.scrollTop=messages.scrollHeight;
}

function rerenderClaimsTable() {
  const table=document.querySelector(".table-wrap tbody");
  if(table) {
    const filtered=filterClaims();
    table.innerHTML=tableRows(filtered);
    const pagination=table.closest(".card").querySelector(".pagination");
    if(pagination) pagination.innerHTML=`<span>Showing ${filtered.length} of ${claims.length} records</span><span>Page 1 of 1</span>`;
  }
}

function openModal(title,body,footer="") {
  document.getElementById("modal").innerHTML=`<div class="modal-header"><h2>${title}</h2><button class="modal-close" data-action="closeModal" aria-label="Close">×</button></div><div class="modal-body">${body}</div>${footer?`<div class="modal-footer">${footer}</div>`:""}`;
  document.getElementById("modalBackdrop").classList.add("open");
}

function closeModal(){document.getElementById("modalBackdrop").classList.remove("open");}

function claimModal(id) {
  const c=claims.find(x=>x.id===id); if(!c)return;
  openModal(`Claim ${c.id}`,`<div class="detail-grid">
    <div class="detail-item"><label>Member</label><strong>${c.name} · ${c.member}</strong></div><div class="detail-item"><label>Provider</label><strong>${c.provider}</strong></div>
    <div class="detail-item"><label>Claim amount</label><strong>${money(c.amount)}</strong></div><div class="detail-item"><label>Risk score</label><strong>${c.risk} · ${c.status}</strong></div>
    <div class="detail-item wide"><label>Detected signal</label><strong>${c.type}</strong></div></div>
    <h3 style="margin:22px 0 10px;font-size:13px">Evidence summary</h3><p style="color:#677287;line-height:1.6">The synthetic model found a ${c.type.toLowerCase()} pattern involving ${c.provider}. Review the supporting billing history and policy rule before disposition.</p>`,
    `<button class="btn" data-action="closeModal">Cancel</button><button class="btn primary" data-action="approve" data-id="${c.id}">Approve for investigation</button>`);
}

function investigationModal(id) {
  const i=investigations.find(x=>x.id===id); if(!i)return;
  openModal(i.title,`<div class="detail-grid"><div class="detail-item"><label>Investigation</label><strong>${i.id}</strong></div><div class="detail-item"><label>Claim</label><strong>${i.claim}</strong></div><div class="detail-item"><label>Owner</label><strong>${i.owner}</strong></div><div class="detail-item"><label>Status</label><strong>${i.status}</strong></div></div><h3 style="margin:22px 0 10px;font-size:13px">Evidence timeline</h3><div class="timeline"><div class="timeline-item"><div class="timeline-dot">1</div><div><strong>Claim ingested</strong><p>Synthetic billing records loaded into the case.</p></div></div><div class="timeline-item"><div class="timeline-dot">2</div><div><strong>Risk signal detected</strong><p>Automated agent identified a review pattern.</p></div></div><div class="timeline-item"><div class="timeline-dot">3</div><div><strong>Evidence pending</strong><p>Reviewer validation remains required.</p></div></div></div>`,
    `<button class="btn" data-action="closeModal">Close</button><button class="btn primary" data-action="completeInvestigation" data-id="${i.id}">Mark reviewed</button>`);
}

function newInvestigationModal() {
  openModal("New investigation",`<form id="investigationForm" class="form-grid"><div class="field"><label for="invClaim">Claim</label><select id="invClaim">${claims.map(c=>`<option>${c.id}</option>`).join("")}</select></div><div class="field"><label for="invOwner">Owner</label><select id="invOwner"><option>Alex Rivera</option><option>Taylor Kim</option><option>Morgan Lee</option></select></div><div class="field wide"><label for="invTitle">Investigation title</label><input id="invTitle" required placeholder="Describe the review objective"></div><div class="field wide"><label for="invNotes">Notes</label><textarea id="invNotes" rows="4" placeholder="Add synthetic evidence or review context"></textarea></div></form>`,
    `<button class="btn" data-action="closeModal">Cancel</button><button class="btn primary" data-action="submitInvestigation">Create investigation</button>`);
}

function reportCreateModal() {
  openModal("Create report",`<form class="form-grid"><div class="field wide"><label for="reportName">Report name</label><input id="reportName" required placeholder="Enter report name"></div><div class="field"><label for="reportType">Format</label><select id="reportType"><option>PDF</option><option>CSV</option></select></div><div class="field"><label for="reportRange">Date range</label><select id="reportRange"><option>Last 30 days</option><option>Last 90 days</option><option>Quarter to date</option></select></div></form>`,
    `<button class="btn" data-action="closeModal">Cancel</button><button class="btn primary" data-action="createReport">Generate report</button>`);
}

function downloadCsv() {
  const csv=["Claim,Member,Provider,Signal,Amount,Risk,Status",...claims.map(c=>[c.id,c.name,c.provider,c.type,c.amount,c.risk,c.state].map(v=>`"${String(v).replace(/"/g,'""')}"`).join(","))].join("\n");
  const blob=new Blob([csv],{type:"text/csv"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a"); a.href=url; a.download="claimsentry-claims.csv"; a.click(); URL.revokeObjectURL(url);
  showToast("Claims CSV exported");
}

document.addEventListener("click",e=>{
  const nav=e.target.closest("[data-page]");
  if(nav){e.preventDefault();render(nav.dataset.page);return;}
  const action=e.target.closest("[data-action]");
  if(!action)return;
  const a=action.dataset.action;
  if(a==="closeModal") closeModal();
  else if(a==="claim") claimModal(action.dataset.id);
  else if(a==="investigation") investigationModal(action.dataset.id);
  else if(a==="investigate") newInvestigationModal();
  else if(a==="submitInvestigation"){
    const title=document.getElementById("invTitle");
    if(!title.value.trim()){title.focus();showToast("Enter an investigation title");return;}
    investigations.unshift({id:`INV-${221+investigations.length}`,claim:document.getElementById("invClaim").value,title:title.value,owner:document.getElementById("invOwner").value,status:"Open",risk:"Medium",updated:"Just now"});
    closeModal(); render("investigations"); showToast("Investigation created");
  } else if(a==="approve"){closeModal();showToast(`Claim ${action.dataset.id} approved for investigation`);}
  else if(a==="completeInvestigation"){closeModal();showToast(`Investigation ${action.dataset.id} marked reviewed`);}
  else if(a==="export") downloadCsv();
  else if(a==="date") showToast("Date range: Last 30 days");
  else if(a==="scan"){showToast("Duplicate scan complete: 17 candidates found");}
  else if(a==="resetGraph"){render("network");showToast("Graph reset");}
  else if(a==="exportGraph"){showToast("Evidence graph exported");}
  else if(a==="node"){showToast(`${action.dataset.label} selected`);}
  else if(a==="runAgent"){showToast(`${action.dataset.agent} completed successfully`);}
  else if(a==="runAll"){showToast("All intelligence agents completed successfully");}
  else if(a==="policy"){showToast(`${action.dataset.name} policy opened`);}
  else if(a==="policyFilter"){showToast("Showing all active and in-review policies");}
  else if(a==="policyAdd"){openModal("Add policy",`<div class="form-grid"><div class="field wide"><label>Policy name</label><input id="policyName" required></div><div class="field wide"><label>Description</label><textarea id="policyDescription" rows="4"></textarea></div></div>`,`<button class="btn" data-action="closeModal">Cancel</button><button class="btn primary" data-action="savePolicy">Save policy</button>`);}
  else if(a==="savePolicy"){const name=document.getElementById("policyName").value.trim();if(!name){showToast("Enter a policy name");return;}policies.push([name,document.getElementById("policyDescription").value,"Review","v1.0"]);closeModal();render("policies");showToast("Policy added");}
  else if(a==="reportCreate") reportCreateModal();
  else if(a==="createReport"){const name=document.getElementById("reportName").value.trim();if(!name){showToast("Enter a report name");return;}closeModal();showToast(`${name} report generated`);}
  else if(a==="download"){showToast(`${action.dataset.name} download started`);}
});

document.getElementById("mobileMenu").addEventListener("click",()=>document.getElementById("sidebar").classList.toggle("open"));
document.getElementById("modalBackdrop").addEventListener("click",e=>{if(e.target===e.currentTarget)closeModal();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal();});

function authView(mode="login"){
  const overlay=document.getElementById("authOverlay");
  overlay.classList.add("open");overlay.setAttribute("aria-hidden","false");
  const title=mode==="register"?"Create your demo account":mode==="forgot"?"Reset password":"Sign in to ClaimSentry";
  overlay.innerHTML=`<section class="auth-card"><div class="brand-mark">CS</div><h1>${title}</h1><p>${mode==="forgot"?"Enter your email to request local demo reset instructions.":"Secure local demonstration workspace"}</p>
    <form id="authForm" class="auth-form">${mode==="register"?'<div class="field"><label>Full name</label><input id="authName" autocomplete="name" required></div>':""}
    <div class="field"><label>Email address</label><input id="authEmail" type="email" autocomplete="email" required></div>
    ${mode==="forgot"?"":'<div class="field"><label>Password</label><div class="password-wrap"><input id="authPassword" type="password" autocomplete="'+(mode==="register"?"new-password":"current-password")+'" required minlength="'+(mode==="register"?"8":"1")+'"><button type="button" class="password-toggle" data-action="togglePassword">Show</button></div></div>'}
    ${mode==="register"?'<div class="field"><label>Role</label><select id="authRole"><option value="investigator">Investigator</option><option value="administrator">Administrator</option></select></div>':""}
    <button class="btn primary auth-submit" type="submit">${mode==="register"?"Continue (demo)":mode==="forgot"?"Request reset (demo)":"Sign in (demo)"}</button>
    ${mode==="login"?'<button class="btn auth-demo" type="button" data-action="demoLogin">Continue in demo mode</button>':""}
    <div class="auth-links">${mode==="login"?'<button type="button" data-action="authMode" data-mode="forgot">Forgot password?</button><button type="button" data-action="authMode" data-mode="register">Create account</button>':'<button type="button" data-action="authMode" data-mode="login">Back to sign in</button>'}</div>
    <div id="authError" class="auth-error" role="alert"></div></form></section>`;
  document.getElementById("authForm").addEventListener("submit",async e=>{
    e.preventDefault();const error=document.getElementById("authError");
    error.textContent=mode==="forgot"?"Demo reset requested. No email was sent.":"Demo mode: no account was created or authenticated.";
    setTimeout(closeAuth,900);
  });
}

function closeAuth(){const overlay=document.getElementById("authOverlay");overlay.classList.remove("open");overlay.setAttribute("aria-hidden","true");overlay.innerHTML="";}
function startAuthenticated(){
  closeAuth();render("overview");
}

document.addEventListener("click",e=>{
  const a=e.target.closest("[data-action]");
  if(!a)return;
  if(a.dataset.action==="authMode")authView(a.dataset.mode);
  if(a.dataset.action==="demoLogin"){startAuthenticated();}
  if(a.dataset.action==="togglePassword"){const input=document.getElementById("authPassword");input.type=input.type==="password"?"text":"password";a.textContent=input.type==="password"?"Show":"Hide";}
  if(a.dataset.action==="logout"){authView("login");showToast("Demo sign-out");}
  if(a.dataset.action==="saveProfile"){const name=document.getElementById("settingName").value.trim();if(!name){showToast("Enter a name");return;}document.getElementById("profileName").textContent=name;showToast("Demo profile saved");}
  if(a.dataset.action==="notificationRead")a.closest(".policy-row").style.opacity=".55";
  if(a.dataset.action==="clearNotifications"){document.querySelectorAll(".policy-row").forEach(el=>el.style.opacity=".55");showToast("Notifications marked read");}
  if(a.dataset.action==="runBilling"){showToast("Anomaly checks complete: 9 deterministic rules evaluated");}
});

render("overview");
