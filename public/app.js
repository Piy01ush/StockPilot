const $ = s => document.querySelector(s);
const api = async (url, options={}) => {
  const res = await fetch(url, { headers: {"Content-Type":"application/json"}, ...options });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
};
const money = n => "₹" + Number(n || 0).toLocaleString("en-IN",{maximumFractionDigits:2});
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2800)}
function esc(v){return String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
const pages=["dashboard","products","inventory","movements","suppliers","reports"];
function navigate(page){pages.forEach(p=>$("#page-"+p).classList.toggle("hidden",p!==page));document.querySelectorAll(".nav").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("#page-title").textContent=page[0].toUpperCase()+page.slice(1).replace("-"," ");loadPage(page)}
document.querySelectorAll(".nav").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.page)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.go)));
$("#today").textContent=new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
async function loadDashboard(){
  const d=await api("/api/dashboard");
  $("#totalProducts").textContent=d.totalProducts;$("#totalWarehouses").textContent=d.totalWarehouses;$("#totalUnits").textContent=Number(d.totalUnits).toLocaleString();$("#lowStockItems").textContent=d.lowStockItems;
  $("#recentRows").innerHTML=d.recent.length?d.recent.map(r=>`<tr><td><b>${esc(r.product_name)}</b></td><td><span class="pill">${esc(r.movement_type)}</span></td><td>${r.quantity}</td><td>${esc(r.to_warehouse||r.from_warehouse||"—")}</td><td>${new Date(r.movement_date).toLocaleDateString()}</td></tr>`).join(""):`<tr><td colspan="5">No movements yet.</td></tr>`;
  const products=await api("/api/products");
  if(window.stockChart)window.stockChart.destroy();
  window.stockChart=new Chart($("#stockChart"),{type:"bar",data:{labels:products.map(p=>p.product_name),datasets:[{label:"Units in stock",data:products.map(p=>Number(p.total_stock)),backgroundColor:"#6484ef",borderRadius:5}]},options:{plugins:{legend:{display:false}},scales:{y:{beginAtZero:true,ticks:{precision:0}}}}});
}
async function loadProducts(){
  const [rows,cats]=await Promise.all([api("/api/products"),api("/api/categories")]);
  $("#productRows").innerHTML=rows.map(p=>`<tr><td><b>${esc(p.product_name)}</b></td><td>${esc(p.sku)}</td><td>${esc(p.category_name)}</td><td>${money(p.unit_price)}</td><td>${p.total_stock}</td></tr>`).join("")||`<tr><td colspan="5">No products found.</td></tr>`;
  $("#categorySelect").innerHTML=cats.map(c=>`<option value="${c.category_id}">${esc(c.category_name)}</option>`).join("");
  $("#movementProduct").innerHTML=rows.map(p=>`<option value="${p.product_id}">${esc(p.product_name)} (${esc(p.sku)})</option>`).join("");
}
async function loadInventory(){
 const rows=await api("/api/inventory");
 $("#inventoryRows").innerHTML=rows.map(r=>`<tr><td><b>${esc(r.product_name)}</b></td><td>${esc(r.sku)}</td><td>${esc(r.warehouse_name)}</td><td>${r.quantity}</td><td>${r.reorder_level}</td><td><span class="pill ${r.stock_status==="Low Stock"?"low":""}">${r.stock_status}</span></td></tr>`).join("")||`<tr><td colspan="6">No inventory records.</td></tr>`;
}
async function loadMovements(){
 const warehouses=await api("/api/warehouses");
 $("#movementWarehouse").innerHTML=warehouses.map(w=>`<option value="${w.warehouse_id}">${esc(w.warehouse_name)}</option>`).join("");
}
async function loadSuppliers(){
 const rows=await api("/api/suppliers");
 $("#supplierRows").innerHTML=rows.map(s=>`<tr><td><b>${esc(s.supplier_name)}</b></td><td>${esc(s.email||"—")}</td><td>${esc(s.phone||"—")}</td><td>${esc(s.address||"—")}</td></tr>`).join("")||`<tr><td colspan="4">No suppliers found.</td></tr>`;
}
async function loadReports(){
 const [rows,activity]=await Promise.all([api("/api/reports/low-stock"),api("/api/activity")]);
 $("#lowRows").innerHTML=rows.map(r=>`<tr><td><b>${esc(r.product_name)}</b></td><td>${esc(r.sku)}</td><td>${esc(r.warehouse_name)}</td><td>${r.quantity}</td><td>${r.reorder_level}</td></tr>`).join("")||`<tr><td colspan="5">No low-stock items. Great!</td></tr>`;
 $("#activityLogs").innerHTML=activity.logs?.length?activity.logs.map(l=>`<div class="log-item"><b>${esc(l.action)}</b> · ${esc(l.entity)} <span style="color:#9aa4b2">— ${new Date(l.createdAt).toLocaleString()}</span></div>`).join(""):esc(activity.message||"No activity logs yet.");
}
async function loadPage(p){try{if(p==="dashboard")await loadDashboard();if(p==="products")await loadProducts();if(p==="inventory")await loadInventory();if(p==="movements"){await loadProducts();await loadMovements()}if(p==="suppliers")await loadSuppliers();if(p==="reports")await loadReports()}catch(e){toast(e.message)}}
$("#showProductForm").addEventListener("click",()=>$("#productForm").classList.remove("hidden"));
$("#cancelProduct").addEventListener("click",()=>$("#productForm").classList.add("hidden"));
$("#productForm").addEventListener("submit",async e=>{e.preventDefault();try{const body=Object.fromEntries(new FormData(e.target));body.unit_price=Number(body.unit_price);body.category_id=Number(body.category_id);await api("/api/products",{method:"POST",body:JSON.stringify(body)});e.target.reset();e.target.classList.add("hidden");toast("Product added successfully.");await loadProducts()}catch(err){toast(err.message)}});
$("#movementForm").addEventListener("submit",async e=>{e.preventDefault();try{const body=Object.fromEntries(new FormData(e.target));body.product_id=Number(body.product_id);body.warehouse_id=Number(body.warehouse_id);body.quantity=Number(body.quantity);const result=await api("/api/movements",{method:"POST",body:JSON.stringify(body)});toast(result.message);e.target.reset();await loadMovements()}catch(err){toast(err.message)}});
(async()=>{try{await api("/api/health");await loadDashboard()}catch(e){toast("Cannot connect to backend/database. Follow README setup steps.")}})();