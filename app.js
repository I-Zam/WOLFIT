// WOLFIT Vendor Page - Google Sheets API Integration
// 20% Commission on Total Sales
// API Key: AIzaSyDGfNsMn-X_a6KgDmQeN7O7nT5YpqxlR0c

const API_KEY = 'AIzaSyDGfNsMn-X_a6KgDmQeN7O7nT5YpqxlR0c';
const SPREADSHEET_ID = '1VoSliGdIktQrGu4ENdeG-nYsRrV2M4Jo-0pzxvweikY'; // WOLFIT Sheet ID
const RANGE = 'INVENTARIO!A:E'; // Correct sheet name
const COMMISSION_RATE = 0.20; // 20% commission

let products = [];
let salesData = [];

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  loadProductsFromSheets();
  loadSalesFromLocalStorage();
  renderProductGrid();
  updateDailySummary();
});

// Fetch products from Google Sheets
async function loadProductsFromSheets() {
  try {
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${RANGE}?key=${API_KEY}`;
    const response = await fetch(url);
    const data = await response.json();
    
    if (data.values) {
      // Skip header row and parse products
      // Column mapping: A=Categoria, B=Producto, C=Precio, D=CANTIDAD, E=Stock
      products = data.values.slice(1).map((row, index) => ({
        id: index,
        name: row[1] || 'Unknown',           // Producto (column B)
        price: parseFloat(row[2]) || 0,      // Precio (column C)
        quantity: parseInt(row[3]) || 0,     // CANTIDAD (column D)
        category: row[0] || 'General',       // Categoria (column A)
        description: row[4] || ''            // Stock (column E)
      }));
      
      renderProductGrid();
    }
  } catch (error) {
    console.error('Error loading products:', error);
    alert('Error loading products from Google Sheets. Check console for details.');
  }
}

// Render product grid
function renderProductGrid() {
  const grid = document.getElementById('productGrid');
  grid.innerHTML = '';
  
  if (products.length === 0) {
    grid.innerHTML = '<div class="loading">No products found. Check your Google Sheet.</div>';
    return;
  }
  
  products.forEach(product => {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
      <h3>${product.name}</h3>
      <p class="price">$${product.price.toFixed(2)}</p>
      <p class="quantity">Stock: ${product.quantity}</p>
      <p class="category">${product.category}</p>
      <button onclick="openSaleModal(${product.id})">Record Sale</button>
    `;
    grid.appendChild(card);
  });
}

// Open sale recording modal
function openSaleModal(productId) {
  const product = products[productId];
  document.getElementById('modalProductName').textContent = product.name;
  document.getElementById('modalProductPrice').textContent = `$${product.price.toFixed(2)}`;
  document.getElementById('saleQuantity').value = 1;
  document.getElementById('saleModal').style.display = 'flex';
  document.getElementById('saleModal').dataset.productId = productId;
  
  // Trigger calculation update
  document.getElementById('saleQuantity').dispatchEvent(new Event('input'));
}

// Close modal
function closeModal() {
  document.getElementById('saleModal').style.display = 'none';
}

// Record sale
function recordSale() {
  const productId = parseInt(document.getElementById('saleModal').dataset.productId);
  const quantity = parseInt(document.getElementById('saleQuantity').value);
  const product = products[productId];
  
  if (quantity <= 0) {
    alert('Quantity must be greater than 0');
    return;
  }
  
  const totalSale = product.price * quantity;
  const commission = totalSale * COMMISSION_RATE;
  const deliveryAmount = totalSale - commission;
  
  const sale = {
    id: Date.now(),
    productId: productId,
    productName: product.name,
    quantity: quantity,
    unitPrice: product.price,
    totalSale: totalSale,
    commission: commission,
    deliveryAmount: deliveryAmount,
    timestamp: new Date().toISOString(),
    date: new Date().toLocaleDateString()
  };
  
  salesData.push(sale);
  saveSalesToLocalStorage();
  updateDailySummary();
  closeModal();
  
  // Show confirmation
  alert(`Sale recorded!\nTotal: $${totalSale.toFixed(2)}\nCommission: $${commission.toFixed(2)}\nDelivery: $${deliveryAmount.toFixed(2)}`);
}

// Save sales to LocalStorage
function saveSalesToLocalStorage() {
  localStorage.setItem('wolfit_sales', JSON.stringify(salesData));
}

// Load sales from LocalStorage
function loadSalesFromLocalStorage() {
  const saved = localStorage.getItem('wolfit_sales');
  if (saved) {
    salesData = JSON.parse(saved);
  }
}

// Update daily summary
function updateDailySummary() {
  const today = new Date().toLocaleDateString();
  const todaySales = salesData.filter(sale => sale.date === today);
  
  const totalSale = todaySales.reduce((sum, sale) => sum + sale.totalSale, 0);
  const totalCommission = todaySales.reduce((sum, sale) => sum + sale.commission, 0);
  const totalDelivery = todaySales.reduce((sum, sale) => sum + sale.deliveryAmount, 0);
  
  document.getElementById('totalSale').textContent = `$${totalSale.toFixed(2)}`;
  document.getElementById('totalCommission').textContent = `$${totalCommission.toFixed(2)}`;
  document.getElementById('totalDelivery').textContent = `$${totalDelivery.toFixed(2)}`;
  
  renderSalesTable(todaySales);
}

// Render sales table
function renderSalesTable(sales) {
  const tbody = document.getElementById('salesTableBody');
  tbody.innerHTML = '';
  
  if (sales.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="no-data">No sales recorded yet</td></tr>';
    return;
  }
  
  sales.forEach(sale => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${sale.productName}</td>
      <td>${sale.quantity}</td>
      <td>$${sale.unitPrice.toFixed(2)}</td>
      <td>$${sale.totalSale.toFixed(2)}</td>
      <td>$${sale.commission.toFixed(2)}</td>
      <td>$${sale.deliveryAmount.toFixed(2)}</td>
      <td><button onclick="deleteSale(${sale.id})" class="delete-btn">Delete</button></td>
    `;
    tbody.appendChild(row);
  });
}

// Delete sale
function deleteSale(saleId) {
  if (confirm('Are you sure you want to delete this sale?')) {
    salesData = salesData.filter(sale => sale.id !== saleId);
    saveSalesToLocalStorage();
    updateDailySummary();
  }
}

// Export to CSV
function exportToCSV() {
  const today = new Date().toLocaleDateString();
  const todaySales = salesData.filter(sale => sale.date === today);
  
  if (todaySales.length === 0) {
    alert('No sales to export for today');
    return;
  }
  
  let csv = 'Product Name,Quantity,Unit Price,Total Sale,Commission (20%),Delivery Amount (80%),Timestamp\n';
  
  todaySales.forEach(sale => {
    csv += `"${sale.productName}",${sale.quantity},$${sale.unitPrice.toFixed(2)},$${sale.totalSale.toFixed(2)},$${sale.commission.toFixed(2)},$${sale.deliveryAmount.toFixed(2)},"${sale.timestamp}"\n`;
  });
  
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `WOLFIT_Sales_${today}.csv`;
  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a);
}

// Clear all sales for the day
function clearDailySales() {
  if (confirm('Are you sure you want to clear all sales for today? This cannot be undone.')) {
    const today = new Date().toLocaleDateString();
    salesData = salesData.filter(sale => sale.date !== today);
    saveSalesToLocalStorage();
    updateDailySummary();
  }
}
