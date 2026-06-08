// script.js
import { products } from './products.js';
import { CartEngine, ToastNotification, SearchAndFilterEngine, AccordionEngine, QuickViewEngine } from './features.js';import { PreloaderEngine } from './features.js';

class AtlasAppOrchestrator {
    constructor() {
        this.cart = new CartEngine();
        this.productsGrid = document.getElementById('main-products-grid');
        this.modalEngine = new QuickViewEngine(this.cart); // Instancia o Modal passando o carrinho
        this.init();
    }

    init() {
        this.handlePreloader();
        this.handleHeaderScroll();
        this.setupCartDrawerListeners();
        new PreloaderEngine();
        new AccordionEngine();
        
        // Inicializa motor de busca e vincula à renderização da vitrine
        new SearchAndFilterEngine((filteredData) => this.renderProductsGrid(filteredData));
        
        // Assina as atualizações de estado do carrinho (Observer Pattern)
        this.cart.subscribe((state) => this.syncCartUI(state));

        // Renderização inicial
        this.renderProductsGrid(products);
        this.cart.notify(); // Força sincronia inicial com LocalStorage
        
        this.setupNewsletter();
        console.log("💎 Atlas Store Enterprise Engine operacional.");
    }

    handlePreloader() {
        window.addEventListener('load', () => {
            const preloader = document.getElementById('preloader');
            if (!preloader) return;
            preloader.style.opacity = '0';
            setTimeout(() => {
                preloader.style.visibility = 'hidden';
                preloader.setAttribute('aria-busy', 'false');
            }, 600);
        });
    }

    handleHeaderScroll() {
        const header = document.getElementById('main-header');
        window.addEventListener('scroll', () => {
            if (window.scrollY > 40) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        });
    }


    renderProductsGrid(data) {
        // ...
        this.productsGrid.innerHTML = data.map((product, index) => `
            <article class="product-card fade-in" style="animation-delay: ${index * 50}ms">
                <div class="product-img-box trigger-modal" data-id="${product.id}" style="cursor: pointer;" title="Ver Detalhes">
                    ${product.badge ? `<span class="card-badge">${product.badge}</span>` : ''}
                    <img src="${product.image}" alt="${product.name}" loading="lazy">
                </div>
                <div class="product-meta">
                    </div>
            </article>
        `).join('');

        this.attachGridEvents();
    }

    attachGridEvents() {
        // Mantém o evento de "Adicionar"
        const addButtons = this.productsGrid.querySelectorAll('.btn-add-grid');
        addButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                const id = parseInt(e.currentTarget.dataset.id);
                const success = this.cart.addItem(id);
                if (success) ToastNotification.show("Produto adicionado ao carrinho com sucesso!", "success");
            });
        });

        // NOVO: Evento de abrir o Modal ao clicar na imagem
        const imgBoxes = this.productsGrid.querySelectorAll('.trigger-modal');
        imgBoxes.forEach(box => {
            box.addEventListener('click', (e) => {
                const id = parseInt(e.currentTarget.dataset.id);
                const product = products.find(p => p.id === id);
                if(product) this.modalEngine.open(product);
            });
        });
    }

    renderProductsGrid(data) {
        if (!this.productsGrid) return;

        if (data.length === 0) {
            this.productsGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 4rem; color: var(--text-muted);">
                    <i class="fa-solid fa-box-open" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                    <p>Nenhum produto encontrado para os critérios selecionados.</p>
                </div>
            `;
            return;
        }

        this.productsGrid.innerHTML = data.map((product, index) => `
            <article class="product-card fade-in" style="animation-delay: ${index * 50}ms">
                <div class="product-img-box">
                    ${product.badge ? `<span class="card-badge">${product.badge}</span>` : ''}
                    <img src="${product.image}" alt="${product.name}" loading="lazy">
                </div>
                <div class="product-meta">
                    <h3>${product.name}</h3>
                    <div class="card-stars">
                        ${'★'.repeat(product.rating)}${'☆'.repeat(5 - product.rating)}
                        <span>(${product.reviewsCount})</span>
                    </div>
                    <div class="price-box">
                        ${product.oldPrice ? `<span class="p-old">R$ ${product.oldPrice.toFixed(2).replace('.', ',')}</span>` : ''}
                        <span class="p-current">R$ ${product.price.toFixed(2).replace('.', ',')}</span>
                    </div>
                    <button class="btn-add-grid" data-id="${product.id}">
                        <i class="fa-solid fa-cart-plus"></i> Adicionar
                    </button>
                </div>
            </article>
        `).join('');

        this.attachGridEvents();
    }

    attachGridEvents() {
        const buttons = this.productsGrid.querySelectorAll('.btn-add-grid');
        buttons.forEach(button => {
            button.addEventListener('click', (e) => {
                const id = parseInt(e.currentTarget.dataset.id);
                const success = this.cart.addItem(id);
                if (success) {
                    ToastNotification.show("Produto adicionado ao carrinho com sucesso!", "success");
                }
            });
        });
    }

    setupCartDrawerListeners() {
        const drawer = document.getElementById('cart-drawer');
        const overlay = document.getElementById('cart-overlay');
        const openBtn = document.getElementById('open-cart-btn');
        const closeBtn = document.getElementById('close-cart-btn');

        const toggle = (open) => {
            drawer.classList.toggle('active', open);
            overlay.classList.toggle('active', open);
            drawer.setAttribute('aria-hidden', (!open).toString());
        };

        openBtn.addEventListener('click', () => toggle(true));
        closeBtn.addEventListener('click', () => toggle(false));
        overlay.addEventListener('click', () => toggle(false));
    }

    syncCartUI(state) {
        // Atualiza contador do Header
        document.getElementById('cart-counter').textContent = this.cart.getTotalCount();

        // Atualiza o corpo do Drawer
        const container = document.getElementById('cart-items-container');
        const checkoutBtn = document.getElementById('checkout-btn');
        
        if (state.length === 0) {
            container.innerHTML = `<p class="cart-empty-msg">Seu carrinho está vazio.</p>`;
            checkoutBtn.disabled = true;
        } else {
            checkoutBtn.disabled = false;
            container.innerHTML = state.map(item => `
                <div class="cart-item">
                    <img src="${item.image}" alt="${item.name}">
                    <div class="cart-item-details">
                        <h4>${item.name}</h4>
                        <p>R$ ${item.price.toFixed(2).replace('.', ',')}</p>
                        <div class="cart-qty-ctrl">
                            <button class="qty-minus" data-id="${item.id}"><i class="fa-solid fa-minus"></i></button>
                            <span>${item.quantity}</span>
                            <button class="qty-plus" data-id="${item.id}"><i class="fa-solid fa-plus"></i></button>
                        </div>
                    </div>
                    <button class="btn-remove-item" data-id="${item.id}" aria-label="Remover item"><i class="fa-solid fa-trash-can"></i></button>
                </div>
            `).join('');

            this.attachCartItemEvents();
        }

        // Sincroniza cálculos financeiros e barra de progresso do frete
        const subtotal = this.cart.getCartSubtotal();
        document.getElementById('cart-subtotal-val').textContent = `R$ ${subtotal.toFixed(2).replace('.', ',')}`;
        this.handleShippingProgressBar(subtotal);
    }

    attachCartItemEvents() {
        const container = document.getElementById('cart-items-container');
        
        container.querySelectorAll('.qty-minus').forEach(b => 
            b.addEventListener('click', (e) => this.cart.updateQuantity(parseInt(e.currentTarget.dataset.id), -1)));
            
        container.querySelectorAll('.qty-plus').forEach(b => 
            b.addEventListener('click', (e) => this.cart.updateQuantity(parseInt(e.currentTarget.dataset.id), 1)));

        container.querySelectorAll('.btn-remove-item').forEach(b => 
            b.addEventListener('click', (e) => {
                this.cart.removeItem(parseInt(e.currentTarget.dataset.id));
                ToastNotification.show("Item removido do carrinho.", "error");
            }));
    }

    handleShippingProgressBar(subtotal) {
        const target = 500; // Meta de R$ 500 para frete grátis
        const bar = document.getElementById('shipping-bar');
        const alertSpan = document.getElementById('shipping-alert');

        if (subtotal === 0) {
            bar.style.width = '0%';
            alertSpan.innerHTML = `Adicione produtos para ganhar <strong>Frete Grátis</strong>`;
            return;
        }

        const percentage = Math.min((subtotal / target) * 100, 100);
        bar.style.width = `${percentage}%`;

        if (subtotal >= target) {
            alertSpan.innerHTML = `<span style="color: var(--accent-success)"><i class="fa-solid fa-circle-check"></i> Parabéns! Você ganhou <strong>Frete Grátis</strong></span>`;
        } else {
            const remaining = target - subtotal;
            alertSpan.innerHTML = `Faltam <strong>R$ ${remaining.toFixed(2).replace('.', ',')}</strong> para ganhar <strong>Frete Grátis</strong>`;
        }
    }

    setupNewsletter() {
        const form = document.getElementById('newsletter-form');
        if (!form) return;

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const emailInput = document.getElementById('news-email');
            
            if (emailInput.validity.valid) {
                ToastNotification.show("Inscrição efetuada com sucesso!", "success");
                form.reset();
            } else {
                ToastNotification.show("Por favor, insira um e-mail válido.", "error");
            }
        });
    }
}

// Inicialização segura do app após o carregamento da árvore DOM
document.addEventListener('DOMContentLoaded', () => {
    new AtlasAppOrchestrator();
});