const findings = [
  {
    id: "NET-01",
    title: "SMB Port 445 Exposed Across Office VLANs",
    severity: "HIGH",
    host: "192.168.10.12 (NAS-01)",
    port: "445/tcp (microsoft-ds)",
    cis: "CIS Control 12 / 4.8",
    fixed: false,
    detail: "Nmap service scan shows SMB accessible from guest/IoT subnet instead of being restricted to workstation subnets.",
    remedy: "Restrict tcp/445 on the firewall to trusted LAN hosts only; disable SMBv1 and enforce SMB signing."
  },
  {
    id: "NET-02",
    title: "Management Interface (SSH/Admin) Open to Broad Subnet",
    severity: "HIGH",
    host: "192.168.10.1 (GW-RTR01)",
    port: "22/tcp & 8443/tcp",
    cis: "CIS Control 4 / 12.2",
    fixed: false,
    detail: "Router SSH and web admin ports respond across the general office network rather than a dedicated management IP/VLAN.",
    remedy: "Move admin access to a dedicated management VLAN/allowlist, enforce key-based SSH auth, and disable password login."
  },
  {
    id: "NET-03",
    title: "Default Router & Printer SNMP/UPnP Settings Enabled",
    severity: "MEDIUM",
    host: "192.168.10.1 & 192.168.10.45",
    port: "1900/udp (UPnP) / 161/udp",
    cis: "CIS Control 4.1 / 4.2",
    fixed: false,
    detail: "Default UPnP port mapping and legacy SNMP community strings remain active on network edge and printer devices.",
    remedy: "Disable UPnP on the gateway, rotate default credentials, and restrict SNMPv3 with authentication/encryption."
  },
  {
    id: "NET-04",
    title: "ICMP Echo & Outbound Egress Filtering Incomplete",
    severity: "LOW",
    host: "192.168.10.0/24",
    port: "Egress Policy",
    cis: "CIS Control 12.6",
    fixed: false,
    detail: "Outbound firewall rules allow unrestricted internal-to-outbound connections without explicit logging on dropped packets.",
    remedy: "Document baseline egress rules, block unauthorized outbound ports, and log denied connections to central syslog."
  }
];

const checklistItems = [
  {
    id: "CHK-1",
    text: "Run monthly Nmap TCP/UDP service scans against critical internal hosts and verify no unexpected open ports appear.",
    cis: "CIS Control 7.1 & 12.1 · Monthly Cadence",
    done: false
  },
  {
    id: "CHK-2",
    text: "Review firewall ACLs quarterly to remove stale allow rules and confirm default-deny ingress/management policies.",
    cis: "CIS Control 4.8 & 12.2 · Quarterly Cadence",
    done: false
  },
  {
    id: "CHK-3",
    text: "Verify routers, switches, firewalls, and printers have default passwords changed and firmware patched.",
    cis: "CIS Control 4.1 & 7.3 · Monthly / Patch Window",
    done: false
  },
  {
    id: "CHK-4",
    text: "Keep guest Wi-Fi and IoT/printer devices isolated from employee workstations and file servers.",
    cis: "CIS Control 12.2 (Network Segmentation) · Ongoing",
    done: false
  }
];

function addLog(message) {
  const box = document.getElementById("auditLog");
  const time = new Date().toTimeString().split(" ")[0];
  const row = document.createElement("div");
  row.className = "log-item";
  row.innerHTML = `<span>${message}</span><span style="color:var(--muted);">${time}</span>`;
  box.prepend(row);
}

function updateMetrics() {
  const openFindings = findings.filter(f => !f.fixed);
  const openPortsCount = openFindings.filter(f => /\d+\/(tcp|udp)/.test(f.port)).length;
  const doneChecks = checklistItems.filter(c => c.done).length;

  const totalChecks = findings.length + checklistItems.length;
  const completedChecks = findings.filter(f => f.fixed).length + doneChecks;
  const score = Math.round((completedChecks / totalChecks) * 100);

  document.getElementById("mOpenPorts").textContent = openPortsCount;
  document.getElementById("mGaps").textContent = openFindings.length;
  document.getElementById("mScore").textContent = `${score}%`;
  document.getElementById("mChecklist").textContent = `${doneChecks} / ${checklistItems.length}`;
}

function renderFindings() {
  const filter = document.getElementById("severityFilter").value;
  const container = document.getElementById("findingsList");

  const visible = findings.filter(f => filter === "ALL" || f.severity === filter);

  container.innerHTML = visible.map(f => `
    <div class="finding ${f.severity}">
      <div class="finding-head">
        <span>${f.id}: ${f.title}</span>
        <span class="badge b-${f.severity}">${f.severity}</span>
      </div>
      <div class="meta">
        ${f.host} · <code>${f.port}</code> · ${f.cis} · Status: <strong>${f.fixed ? "HARDENED" : "OPEN"}</strong>
      </div>
      <div class="desc">${f.detail}</div>
      <div class="remedy"><strong>Fix:</strong> ${f.remedy}</div>
      <button class="mini-btn" style="margin-top:8px;" onclick="toggleFinding('${f.id}')">
        ${f.fixed ? "Mark as Open" : "Mark as Hardened"}
      </button>
    </div>
  `).join("");

  updateMetrics();
}

function toggleFinding(id) {
  const item = findings.find(f => f.id === id);
  if (!item) return;
  item.fixed = !item.fixed;
  renderFindings();
  addLog(`${item.id} marked ${item.fixed ? "HARDENED" : "OPEN"} (${item.host})`);
}

function renderChecklist() {
  const container = document.getElementById("checklistContainer");
  container.innerHTML = checklistItems.map(c => `
    <label class="check-row">
      <input type="checkbox" ${c.done ? "checked" : ""} onchange="toggleChecklist('${c.id}')" />
      <span>
        ${c.text}
        <span class="check-cis">${c.cis}</span>
      </span>
    </label>
  `).join("");
  updateMetrics();
}

function toggleChecklist(id) {
  const item = checklistItems.find(c => c.id === id);
  if (!item) return;
  item.done = !item.done;
  updateMetrics();
  addLog(`${item.id} ${item.done ? "completed" : "unchecked"}`);
}

function resetChecklist() {
  checklistItems.forEach(c => { c.done = false; });
  renderChecklist();
  addLog("Recurring CIS checklist reset");
}

function runAuditScan() {
  renderFindings();
  addLog("Completed Nmap service & firewall rule audit on 192.168.10.0/24");
}

function exportAuditJson() {
  const payload = {
    subnet: "192.168.10.0/24",
    generatedAt: new Date().toISOString(),
    findings,
    checklist: checklistItems
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "network-hardening-audit.json";
  a.click();
  URL.revokeObjectURL(url);
  addLog("Exported network-hardening-audit.json");
}

renderFindings();
renderChecklist();
addLog("Network Hardening Audit initialized for 192.168.10.0/24");