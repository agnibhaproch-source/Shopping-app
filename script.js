const productGrid = document.getElementById('product-grid');
const searchInput = document.getElementById('search-input');
const priceRange = document.getElementById('price-range');
const priceVal = document.getElementById('price-val');
const cartCountElement = document.getElementById('cart-count');
const categoryItems = document.querySelectorAll('.cat-item');

let allProducts = [];
let cartCount = 0;
let cart = [];
let currentCategory = 'all';
let wishlist = [];
let pageSize = 8;
let currentPage = 1;
let sortMode = 'default';

// Toast notification helper
function showToast(message, duration = 2400) {
    const toast = document.getElementById('toast');
    if(!toast) return;
    toast.innerText = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), duration);
}

// Back-to-top button visibility
const backToTopBtn = document.getElementById('back-to-top');
if(backToTopBtn) {
    window.addEventListener('scroll', () => {
        if(window.scrollY > 400) {
            backToTopBtn.classList.add('visible');
        } else {
            backToTopBtn.classList.remove('visible');
        }
    });
    backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

// Fetch products from the API
async function fetchProducts() {
    try {
        const response = await fetch('https://fakestoreapi.com/products');
        allProducts = await response.json();
        enrichProducts(allProducts);
        populateBrandFilters(allProducts);
        populateColorFilters();
        loadWishlist();
        applyFilters();
    } catch (error) {
        productGrid.innerHTML = `<p>Error loading collection.</p>`;
    }
}

function enrichProducts(list){
    const brands = ['Archetype','LuxeCo','Nordara','Haven','Aurelle','OldTown'];
    const palette = ['#111827','#7c3aed','#06b6d4','#f97316','#e11d48','#10b981','#f59e0b','#ef4444','#8b5cf6'];
    list.forEach((p, i) => {
        p.brand = brands[i % brands.length];
        p.colors = [ palette[i % palette.length], palette[(i+2) % palette.length] ];
        p.sizes = (p.category && p.category.toLowerCase().includes('clothing')) ? ['S','M','L','XL'] : [];
    });
}

function populateBrandFilters(list){
    const select = document.getElementById('brand-select');
    if(!select) return;
    const brands = Array.from(new Set(list.map(p=>p.brand))).sort();
    brands.forEach(b => { const opt = document.createElement('option'); opt.value = b; opt.innerText = b; select.appendChild(opt); });
    select.addEventListener('change', ()=>applyFilters());
}

function populateColorFilters(){
    const container = document.getElementById('color-filters');
    if(!container) return;
    const colors = ['#111827','#7c3aed','#06b6d4','#f97316','#e11d48','#10b981','#f59e0b','#ef4444','#8b5cf6'];
    colors.forEach(c=>{
        const sw = document.createElement('button');
        sw.className = 'swatch';
        sw.style.background = c;
        sw.dataset.color = c;
        sw.addEventListener('click', ()=>{ document.querySelectorAll('.swatch').forEach(s=>s.classList.remove('active')); sw.classList.add('active'); applyFilters(); });
        container.appendChild(sw);
    });
    const ratingSelect = document.getElementById('rating-select');
    if(ratingSelect) ratingSelect.addEventListener('change', ()=>applyFilters());
}

function readFilterChoices(){
    const brand = document.getElementById('brand-select')?.value || 'all';
    const minRating = Number(document.getElementById('rating-select')?.value || 0);
    const activeSw = document.querySelector('#color-filters .swatch.active');
    const color = activeSw ? activeSw.dataset.color : null;
    return { brand, minRating, color };
}

// double-click a color filter to clear it
const colorFiltersEl = document.getElementById('color-filters');
if(colorFiltersEl){
    colorFiltersEl.addEventListener('dblclick', (e)=>{
        if(e.target && e.target.classList && e.target.classList.contains('swatch')){
            document.querySelectorAll('#color-filters .swatch').forEach(s=>s.classList.remove('active'));
            applyFilters();
        }
    });
}

// Add to Cart Function
function addToCart(product, variant = null, qty = 1) {
    // add product to cart (increase qty if exists). Variant is optional.
    const key = variant ? `${product.id}::${variant.color||''}::${variant.size||''}` : `${product.id}::`;
    const existing = cart.find(p => p._key === key);
    if (existing) {
        existing.qty += qty;
    } else {
        const item = { ...product, qty: qty, _key: key };
        if(variant) item.variant = variant;
        cart.push(item);
    }
    // update count
    cartCount = cart.reduce((s, p) => s + p.qty, 0);
    cartCountElement.innerText = cartCount;
    renderCartItems();
    saveCart();
    // bump animation on cart button
    cartBtn.classList.add('bump');
    setTimeout(() => cartBtn.classList.remove('bump'), 300);
    // show toast
    showToast('✓ Added to bag');
}

// Render products
function renderProducts(products) {
    productGrid.innerHTML = '';
    
    products.forEach((product, index) => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        productCard.style.animationDelay = `${index * 0.06}s`;

        const description = product.description ? product.description.substring(0, 120) + '...' : '';
        const rating = product.rating ? product.rating.rate : 0;
        const reviews = product.rating ? product.rating.count : 0;

        productCard.innerHTML = `
            <div class="img-container">
                <img loading="lazy" src="${product.image}" alt="${product.title}">
            </div>
            <div class="swatch-row">
                ${ (product.colors||[]).map(c=>`<span class="swatch" style="background:${c}"></span>`).join('') }
            </div>
            <button class="wish-btn" title="Save for later" aria-label="Save for later">
                <svg viewBox="0 0 24 24"><path d="M12 21s-6.716-4.8-9.486-7.2C-1.8 10.8 2.3 4.4 7 6.4 9.1 7.5 12 10 12 10s2.9-2.5 5-3.6c4.7-2 8.8 4.4 4.486 7.4C18.716 16.2 12 21 12 21z"/></svg>
            </button>
            <button class="quick-add" title="Quick add" aria-label="Quick add">
                <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M10 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm6 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM7.2 6l.9 2h8.2a1 1 0 0 1 .95 1.32l-1.6 4.49a2 2 0 0 1-1.9 1.19H9.3"/>
                    <path d="M6 6h15l-1.6 4.5" fill="none" stroke="none"/>
                    <path d="M4 4h2l1.4 3.2" fill="none" stroke="none"/>
                </svg>
                <span class="qa-tooltip">Added</span>
            </button>
            <div class="product-info">
                <span class="category">${product.category}</span>
                <h3 title="${product.title}">${product.title.substring(0, 48)}${product.title.length>48?'...':''}</h3>
                <p class="desc">${description}</p>
                <div class="meta-row">
                    <p class="price">$${product.price.toFixed(2)}</p>
                    <div class="rating">${'★'.repeat(Math.round(rating))}<span class="reviews">(${reviews})</span></div>
                </div>
                <div class="card-actions">
                    <button class="add-btn">Add to Bag</button>
                    <button class="details-btn">View</button>
                </div>
            </div>
        `;

        // attach listeners
        productGrid.appendChild(productCard);
        const addBtn = productCard.querySelector('.add-btn');
        addBtn.addEventListener('click', () => addToCart(product));
        const quickAdd = productCard.querySelector('.quick-add');
        quickAdd.addEventListener('click', () => {
            // animate and show tooltip
            quickAdd.classList.add('clicked');
            const tip = quickAdd.querySelector('.qa-tooltip');
            tip.classList.add('visible');
            setTimeout(()=>{ tip.classList.remove('visible'); quickAdd.classList.remove('clicked'); }, 700);
            const srcImg = productCard.querySelector('img');
            animateImageToCart(srcImg, product);
        });
        const detailsBtn = productCard.querySelector('.details-btn');
        detailsBtn.addEventListener('click', () => showProductModal(product));

        // wishlist toggle
        const wishBtn = productCard.querySelector('.wish-btn');
        const isSaved = wishlist.includes(product.id);
        if(isSaved) wishBtn.classList.add('active');
        wishBtn.addEventListener('click', () => { toggleWishlist(product.id, wishBtn); });
    });
}

// Sorting helper
function sortProducts(list){
    if(sortMode === 'price-asc') return list.sort((a,b)=>a.price-b.price);
    if(sortMode === 'price-desc') return list.sort((a,b)=>b.price-a.price);
    if(sortMode === 'rating-desc') return list.sort((a,b)=> (b.rating?.rate||0) - (a.rating?.rate||0));
    if(sortMode === 'alpha') return list.sort((a,b)=> a.title.localeCompare(b.title));
    return list;
}

function paginate(list){
    const total = list.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    if(currentPage > pages) currentPage = pages;
    const start = (currentPage-1)*pageSize;
    const pageItems = list.slice(start, start+pageSize);
    renderPagination(pages);
    return pageItems;
}

function renderPagination(totalPages){
    const pag = document.getElementById('pagination');
    if(!pag) return;
    pag.innerHTML = '';
    if(totalPages <= 1) return;

    // helper: animate and change page
    function changePage(page){
        if(page === currentPage) return;
        productGrid.classList.add('page-changing');
        setTimeout(()=>{
            currentPage = page;
            applyFilters(true);
            productGrid.classList.remove('page-changing');
            document.documentElement.scrollTop = 380;
        }, 160);
    }

    const createBtn = (label, page, disabled=false) => {
        const btn = document.createElement('button');
        btn.className = 'page-btn' + (page===currentPage ? ' active' : '');
        btn.innerText = label;
        if(disabled) btn.disabled = true;
        btn.addEventListener('click', ()=> changePage(page));
        return btn;
    };

    // first / prev
    pag.appendChild(createBtn('«', 1, currentPage===1));
    pag.appendChild(createBtn('‹', Math.max(1, currentPage-1), currentPage===1));

    // numbered pages
    for(let i=1;i<=totalPages;i++){
        const btn = document.createElement('button');
        btn.className = 'page-btn' + (i===currentPage ? ' active' : '');
        btn.innerText = i;
        btn.addEventListener('click', ()=> changePage(i));
        pag.appendChild(btn);
    }

    // next / last
    pag.appendChild(createBtn('›', Math.min(totalPages, currentPage+1), currentPage===totalPages));
    pag.appendChild(createBtn('»', totalPages, currentPage===totalPages));
}

// Wishlist persistence
function saveWishlist(){ try{ localStorage.setItem('luxe_wish_v1', JSON.stringify(wishlist)); }catch(e){} }
function loadWishlist(){ try{ const raw = localStorage.getItem('luxe_wish_v1'); if(raw) wishlist = JSON.parse(raw); }catch(e){} }
function toggleWishlist(id, btn){ 
    const idx = wishlist.indexOf(id); 
    if(idx===-1){ 
        wishlist.push(id); 
        btn.classList.add('active'); 
        showToast('♥ Saved to wishlist');
    } else { 
        wishlist.splice(idx,1); 
        btn.classList.remove('active'); 
        showToast('Removed from wishlist');
    } 
    saveWishlist(); 
}

// Filter Logic
function applyFilters(keepPage = false) {
    const query = searchInput.value.toLowerCase();
    const maxPrice = parseFloat(priceRange.value);
    priceVal.textContent = `$${maxPrice}`;
    // reset page when filters change unless caller requested to keep current page
    if(!keepPage) currentPage = 1;

    const { brand, minRating, color } = readFilterChoices();

    let filtered = allProducts.filter(item => {
        const matchesSearch = item.title.toLowerCase().includes(query);
        const matchesPrice = item.price <= maxPrice;
        const matchesCategory = currentCategory === 'all' || item.category === currentCategory;
        const matchesBrand = (brand === 'all') || (item.brand === brand);
        const matchesRating = (item.rating?.rate || 0) >= minRating;
        const matchesColor = !color || (item.colors && item.colors.includes(color));
        return matchesSearch && matchesPrice && matchesCategory && matchesBrand && matchesRating && matchesColor;
    });

    // apply sorting
    filtered = sortProducts(filtered.slice());

    // show result count
    const resultCount = document.getElementById('result-count');
    if(resultCount) {
        resultCount.innerText = filtered.length === 0 ? 'No products found.' : `${filtered.length} product${filtered.length !== 1 ? 's' : ''} found.`;
    }

    // paginate and render
    const pageItems = paginate(filtered);
    renderProducts(pageItems);
}

// Category Click Handler
categoryItems.forEach(item => {
    item.addEventListener('click', () => {
        // UI Update
        categoryItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        
        // Logical Update
        currentCategory = item.getAttribute('data-category');
        applyFilters();
    });
});

// Event Listeners
searchInput.addEventListener('input', () => applyFilters());
const sortSelect = document.getElementById('sort-select');
if(sortSelect) sortSelect.addEventListener('change', (e)=>{ sortMode = e.target.value; applyFilters(); });
// Update range background fill and apply filters
function setRangeFill(range){
    if(!range) return;
    const val = Number(range.value);
    const min = Number(range.min || 0);
    const max = Number(range.max || 100);
    const percent = Math.round(((val - min) / (max - min)) * 100);
    const root = getComputedStyle(document.documentElement);
    const fill = root.getPropertyValue('--accent2') || '#06b6d4';
    range.style.background = `linear-gradient(90deg, ${fill.trim()} ${percent}%, #ECECEC ${percent}%)`;
}

priceRange.addEventListener('input', () => { setRangeFill(priceRange); applyFilters(); });

// initialize fill immediately
setRangeFill(priceRange);

// Cart drawer rendering and toggling
const cartDrawer = document.getElementById('cart-drawer');
const cartItemsEl = document.getElementById('cart-items');
const cartTotalEl = document.getElementById('cart-total');
const cartBtn = document.getElementById('cart-btn');
const closeCartBtn = document.getElementById('close-cart');
// checkout modal elements
const checkoutModal = document.getElementById('checkout-modal');
const checkoutOverlay = document.getElementById('checkout-overlay');
const checkoutClose = document.getElementById('checkout-close');
const checkoutBtn = document.getElementById('checkout-btn');
const checkoutForm = document.getElementById('checkout-form');
const checkoutSummary = document.getElementById('checkout-summary');
const placeOrderBtn = document.getElementById('place-order-btn');
const checkoutCancel = document.getElementById('checkout-cancel');
const checkoutResult = document.getElementById('checkout-result');
// modal elements
const detailsModal = document.getElementById('details-modal');
const modalOverlay = document.getElementById('modal-overlay');
const modalClose = document.getElementById('modal-close');
const modalImg = document.getElementById('modal-img');
const modalTitle = document.getElementById('modal-title');
const modalDesc = document.getElementById('modal-desc');
const modalPrice = document.getElementById('modal-price');
const modalRating = document.getElementById('modal-rating');
const modalAdd = document.getElementById('modal-add');
const modalCheck = document.getElementById('modal-check');

function saveCart(){
    try{ localStorage.setItem('luxe_cart_v1', JSON.stringify(cart)); }catch(e){ /* ignore */ }
}

function loadCart(){
    try{
        const raw = localStorage.getItem('luxe_cart_v1');
        if(raw){ cart = JSON.parse(raw); cartCount = cart.reduce((s,p)=>s+p.qty,0); cartCountElement.innerText = cartCount; renderCartItems(); }
    }catch(e){ console.warn('Could not load cart', e); }
}

function showProductModal(product){
    modalImg.src = product.image || '';
    modalTitle.innerText = product.title || '';
    modalDesc.innerText = product.description || '';
    modalPrice.innerText = product.price ? product.price.toFixed(2) : '0.00';
    const rating = product.rating ? product.rating.rate : 0;
    modalRating.innerText = '★'.repeat(Math.round(rating)) + (product.rating?` (${product.rating.count})`: '');

    // populate modal variants
    const colorContainer = document.getElementById('modal-color');
    const sizeSelect = document.getElementById('modal-size');
    const qtyInput = document.getElementById('modal-qty');
    colorContainer.innerHTML = '';
    sizeSelect.innerHTML = '';
    qtyInput.value = 1;
    (product.colors || []).forEach(c=>{
        const b = document.createElement('button');
        b.className = 'swatch';
        b.style.background = c; b.dataset.color = c;
        b.addEventListener('click', ()=>{ document.querySelectorAll('#modal-color .swatch').forEach(s=>s.classList.remove('active')); b.classList.add('active'); });
        colorContainer.appendChild(b);
    });
    if((product.sizes || []).length){
        const def = document.createElement('option'); def.value=''; def.innerText='Select size'; sizeSelect.appendChild(def);
        product.sizes.forEach(s=>{ const o = document.createElement('option'); o.value = s; o.innerText = s; sizeSelect.appendChild(o); });
    }

    detailsModal.classList.remove('hidden');

    modalAdd.onclick = () => {
        const chosenColor = document.querySelector('#modal-color .swatch.active')?.dataset.color;
        const chosenSize = document.getElementById('modal-size')?.value;
        const qty = Number(document.getElementById('modal-qty')?.value || 1);
        const variant = { color: chosenColor, size: chosenSize };
        animateImageToCart(modalImg, product, variant, qty);
        detailsModal.classList.add('hidden');
    };
    modalCheck.onclick = () => {
        const chosenColor = document.querySelector('#modal-color .swatch.active')?.dataset.color;
        const chosenSize = document.getElementById('modal-size')?.value;
        const qty = Number(document.getElementById('modal-qty')?.value || 1);
        const variant = { color: chosenColor, size: chosenSize };
        animateImageToCart(modalImg, product, variant, qty);
        detailsModal.classList.add('hidden');
        setTimeout(()=>toggleCart(true), 900);
    };
}

function hideProductModal(){ detailsModal.classList.add('hidden'); }

modalOverlay.addEventListener('click', hideProductModal);
modalClose.addEventListener('click', hideProductModal);

// animate image flying to cart then add product
function animateImageToCart(imgEl, product, variant, qty=1){
    if(!imgEl) { addToCart(product, variant, qty); return; }
    const imgRect = imgEl.getBoundingClientRect();
    const cartRect = cartBtn.getBoundingClientRect();

    const clone = imgEl.cloneNode(true);
    clone.className = 'fly-img';
    clone.style.left = `${imgRect.left}px`;
    clone.style.top = `${imgRect.top}px`;
    clone.style.width = `${imgRect.width}px`;
    clone.style.height = `${imgRect.height}px`;
    clone.style.opacity = '1';
    document.body.appendChild(clone);

    // force layout
    clone.getBoundingClientRect();

    const targetX = cartRect.left + (cartRect.width/2) - (imgRect.left + imgRect.width/2);
    const targetY = cartRect.top + (cartRect.height/2) - (imgRect.top + imgRect.height/2);

    requestAnimationFrame(()=>{
        clone.style.transform = `translate(${targetX}px, ${targetY}px) scale(0.18) rotate(20deg)`;
        clone.style.opacity = '0.01';
    });

    const cleanup = () => { try{ clone.remove(); }catch(e){} addToCart(product, variant, qty); };

    // fallback / cleanup after animation
    clone.addEventListener('transitionend', cleanup, { once: true });
    setTimeout(() => { if(document.body.contains(clone)){ cleanup(); } }, 900);
}

function renderCartItems(){
    cartItemsEl.innerHTML = '';
    let total = 0;
    cart.forEach(item => {
        total += item.price * item.qty;
        const row = document.createElement('div');
        row.className = 'cart-item';
        row.innerHTML = `
            <img src="${item.image}" alt="${item.title}">
            <div class="ci-info">
                <div class="ci-title">${item.title.substring(0,48)}${item.title.length>48?'...':''}</div>
                <div class="ci-meta">$${item.price.toFixed(2)} &times; ${item.qty}</div>
                ${ item.variant ? `<div class="ci-variant">${item.variant.color ? 'Color: <span class="ci-color" style="background:${item.variant.color}"></span>' : ''} ${item.variant.size? 'Size: '+item.variant.size : ''}</div>` : '' }
            </div>
            <div class="ci-actions">
                <button class="ci-minus" aria-label="Decrease quantity" title="Decrease quantity">−</button>
                <button class="ci-plus" aria-label="Increase quantity" title="Increase quantity">+</button>
                <button class="ci-remove" aria-label="Remove from cart" title="Remove from cart">✕</button>
            </div>
        `;
        cartItemsEl.appendChild(row);
        row.querySelector('.ci-plus').addEventListener('click', () => { item.qty += 1; cartCountElement.innerText = cart.reduce((s,p)=>s+p.qty,0); renderCartItems(); saveCart(); });
        row.querySelector('.ci-minus').addEventListener('click', () => { item.qty -= 1; if(item.qty<=0){ cart = cart.filter(c=>c.id!==item.id);} cartCountElement.innerText = cart.reduce((s,p)=>s+p.qty,0); renderCartItems(); saveCart(); });
        row.querySelector('.ci-remove').addEventListener('click', () => { cart = cart.filter(c=>c.id!==item.id); cartCountElement.innerText = cart.reduce((s,p)=>s+p.qty,0); renderCartItems(); saveCart(); });
    });
    cartTotalEl.innerText = total.toFixed(2);
    saveCart();
}

// SHOW checkout modal and populate summary
function showCheckout(){
    if(!checkoutModal) return;
    // build a simple summary
    checkoutSummary.innerHTML = '';
    if(cart.length === 0){ checkoutSummary.innerHTML = '<p>Your cart is empty.</p>'; }
    else{
        const ul = document.createElement('div');
        ul.className = 'co-items';
        cart.forEach(it => {
            const div = document.createElement('div');
            div.className = 'co-row';
            div.innerHTML = `<div class="co-title">${it.title.substring(0,60)}${it.title.length>60?'...':''}</div><div class="co-meta">${it.qty} × $${it.price.toFixed(2)}</div>`;
            ul.appendChild(div);
        });
        const tot = document.createElement('div'); tot.className='co-total'; tot.innerText = 'Total: $' + cart.reduce((s,i)=>s+i.price*i.qty,0).toFixed(2);
        checkoutSummary.appendChild(ul);
        checkoutSummary.appendChild(tot);
    }
    checkoutResult.innerText = '';
    checkoutModal.classList.remove('hidden');
    // focus first input for accessibility
    const nameIn = document.getElementById('co-name'); if(nameIn) nameIn.focus();
}

function hideCheckout(){ if(!checkoutModal) return; checkoutModal.classList.add('hidden'); }

function placeOrder(){
    // minimal validation
    const name = (document.getElementById('co-name')||{}).value || '';
    const email = (document.getElementById('co-email')||{}).value || '';
    const address = (document.getElementById('co-address')||{}).value || '';
    if(!name || !email || !address){ checkoutResult.innerText = 'Please fill all fields.'; return; }
    // simulate order
    checkoutResult.innerText = 'Placing order...';
    setTimeout(()=>{
        checkoutResult.innerText = 'Thank you — your order is placed!';
        // clear cart
        cart = [];
        cartCount = 0;
        cartCountElement.innerText = 0;
        renderCartItems();
        saveCart();
        // show success toast
        showToast('🎉 Order placed successfully!', 3000);
        // close after a moment
        setTimeout(()=>{ hideCheckout(); toggleCart(false); }, 1400);
    }, 900);
}

function toggleCart(open){
    if(open){ cartDrawer.classList.remove('hidden'); } else { cartDrawer.classList.add('hidden'); }
}

cartBtn.addEventListener('click', () => toggleCart(true));
closeCartBtn.addEventListener('click', () => toggleCart(false));

// Checkout wiring
if(checkoutBtn) checkoutBtn.addEventListener('click', (e)=>{ e.preventDefault(); showCheckout(); });
if(checkoutClose) checkoutClose.addEventListener('click', hideCheckout);
if(checkoutOverlay) checkoutOverlay.addEventListener('click', hideCheckout);
if(checkoutCancel) checkoutCancel.addEventListener('click', hideCheckout);
if(placeOrderBtn) placeOrderBtn.addEventListener('click', placeOrder);

// Global keyboard handlers for accessibility
window.addEventListener('keydown', (e)=>{
    if(e.key === 'Escape'){
        hideProductModal();
        toggleCart(false);
        hideCheckout();
    }
});

// ensure cart updates when fetch completes
// ensure cart updates when fetch completes
window.addEventListener('load', () => { loadCart(); loadWishlist(); cartCountElement.innerText = cartCount; document.getElementById('year').innerText = new Date().getFullYear(); });

// Initialize
fetchProducts();