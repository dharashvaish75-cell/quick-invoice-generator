const STORAGE_KEY = "quick_invoice_builder_v1";

function todayISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
}

let data = {
  docType: "INVOICE",
  currency: "₹",
  docNumber: "INV-2026-001",
  issueDate: todayISO(0),
  dueDate: todayISO(7),
  fromName: "",
  fromDetails: "",
  toName: "",
  toDetails: "",
  discountRate: 0,
  taxRate: 18,
  notes: "Thank you for your business. Please remit payment by the due date.",
  items: [
    { description: "Service or Product Description", qty: 1, rate: 10000 }
  ]
};

const fields = [
  "docType", "currency", "docNumber", "issueDate", "dueDate",
  "fromName", "fromDetails", "toName", "toDetails",
  "discountRate", "taxRate", "notes"
];

function formatCurrency(val) {
  const locale = data.currency === "₹" ? "en-IN" : "en-US";
  return `${data.currency}${Number(val || 0).toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      data = { ...data, ...JSON.parse(raw) };
    } catch (e) {
      console.error("Could not parse saved invoice data", e);
    }
  }
  syncInputs();
}

function syncInputs() {
  fields.forEach((key) => {
    const el = document.getElementById(key);
    if (el) el.value = data[key];
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderItemsEditor() {
  const container = document.getElementById("itemsEditor");
  container.innerHTML = data.items
    .map((item, idx) => `
      <div class="item-row-edit">
        <div class="field">
          <label>Item Description</label>
          <input type="text" value="${escapeHtml(item.description)}" oninput="updateItem(${idx}, 'description', this.value)" />
        </div>
        <div class="item-nums">
          <div class="field">
            <label>Qty</label>
            <input type="number" min="0" step="1" value="${item.qty}" oninput="updateItem(${idx}, 'qty', this.value)" />
          </div>
          <div class="field">
            <label>Unit Rate (${data.currency})</label>
            <input type="number" min="0" step="0.01" value="${item.rate}" oninput="updateItem(${idx}, 'rate', this.value)" />
          </div>
          <button type="button" class="btn btn-danger btn-sm" onclick="removeItem(${idx})">Remove</button>
        </div>
      </div>
    `)
    .join("");
}

window.updateItem = function (idx, field, val) {
  if (!data.items[idx]) return;
  data.items[idx][field] = field === "description" ? val : parseFloat(val) || 0;
  saveData();
  renderPreview();
};

window.removeItem = function (idx) {
  if (data.items.length <= 1) return;
  data.items.splice(idx, 1);
  saveData();
  renderItemsEditor();
  renderPreview();
};

function renderPreview() {
  document.getElementById("pvDocType").textContent = data.docType;
  document.getElementById("pvDocNumber").textContent = data.docNumber || "-";
  document.getElementById("pvIssueDate").textContent = data.issueDate || "-";
  document.getElementById("pvDueDate").textContent = data.dueDate || "-";
  document.getElementById("pvFromName").textContent = data.fromName || "Your Business Name";
  document.getElementById("pvFromDetails").textContent = data.fromDetails || "Your Address & Contact Details";
  document.getElementById("pvToName").textContent = data.toName || "Client Name";
  document.getElementById("pvToDetails").textContent = data.toDetails || "Client Address & Contact";
  document.getElementById("pvNotes").textContent = data.notes || "-";

  const tbody = document.getElementById("pvItemsBody");
  let subtotal = 0;

  tbody.innerHTML = data.items
    .map((item) => {
      const amount = (Number(item.qty) || 0) * (Number(item.rate) || 0);
      subtotal += amount;
      return `
        <tr>
          <td>${escapeHtml(item.description || "Untitled item")}</td>
          <td class="col-num">${item.qty}</td>
          <td class="col-num">${formatCurrency(item.rate)}</td>
          <td class="col-num">${formatCurrency(amount)}</td>
        </tr>
      `;
    })
    .join("");

  const discountRate = Number(data.discountRate) || 0;
  const taxRate = Number(data.taxRate) || 0;
  const discountAmt = subtotal * (discountRate / 100);
  const taxable = Math.max(0, subtotal - discountAmt);
  const taxAmt = taxable * (taxRate / 100);
  const grandTotal = taxable + taxAmt;

  document.getElementById("pvSubtotal").textContent = formatCurrency(subtotal);
  document.getElementById("pvDiscountRate").textContent = discountRate;
  document.getElementById("pvDiscountAmt").textContent = `-${formatCurrency(discountAmt)}`;
  document.getElementById("pvDiscountRow").style.display = discountRate > 0 ? "flex" : "none";
  document.getElementById("pvTaxRate").textContent = taxRate;
  document.getElementById("pvTaxAmt").textContent = formatCurrency(taxAmt);
  document.getElementById("pvGrandTotal").textContent = formatCurrency(grandTotal);
}

fields.forEach((key) => {
  const el = document.getElementById(key);
  if (!el) return;
  const handler = () => {
    data[key] = (key === "discountRate" || key === "taxRate") ? (parseFloat(el.value) || 0) : el.value;
    saveData();
    if (key === "currency") renderItemsEditor();
    renderPreview();
  };
  el.addEventListener("input", handler);
  el.addEventListener("change", handler);
});

document.getElementById("addItemBtn").addEventListener("click", () => {
  data.items.push({ description: "", qty: 1, rate: 0 });
  saveData();
  renderItemsEditor();
  renderPreview();
});

document.getElementById("printBtn").addEventListener("click", () => {
  window.print();
});

document.getElementById("sampleBtn").addEventListener("click", () => {
  data = {
    docType: "INVOICE",
    currency: "₹",
    docNumber: "INV-2026-104",
    issueDate: todayISO(0),
    dueDate: todayISO(7),
    fromName: "Apex Studio & Productions",
    fromDetails: "42 Park Avenue, Bengaluru, India\nPhone: +91 98765 43210 | billing@apexstudio.in",
    toName: "Horizon Corporate Events",
    toDetails: "18 Residency Road, Mumbai, India\nAttn: Operations Team",
    discountRate: 5,
    taxRate: 18,
    notes: "Payment due within 7 days via NEFT/UPI.\nThank you for working with us!",
    items: [
      { description: "Stage Production & On-Ground Coordination (2 Days)", qty: 2, rate: 25000 },
      { description: "Sponsor Branding Deck & Collateral Design", qty: 1, rate: 15000 },
      { description: "Event Highlights & BTS Reel Editing", qty: 3, rate: 4500 }
    ]
  };
  syncInputs();
  saveData();
  renderItemsEditor();
  renderPreview();
});

document.getElementById("resetBtn").addEventListener("click", () => {
  if (!confirm("Clear current invoice fields?")) return;
  data = {
    docType: "INVOICE",
    currency: "₹",
    docNumber: "INV-2026-001",
    issueDate: todayISO(0),
    dueDate: todayISO(7),
    fromName: "",
    fromDetails: "",
    toName: "",
    toDetails: "",
    discountRate: 0,
    taxRate: 18,
    notes: "",
    items: [{ description: "", qty: 1, rate: 0 }]
  };
  syncInputs();
  saveData();
  renderItemsEditor();
  renderPreview();
});

loadData();
renderItemsEditor();
renderPreview();
