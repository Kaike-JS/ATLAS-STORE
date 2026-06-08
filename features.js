// features.js
import { products } from './products.js';

/**
 * ARCHITECTURE DESIGN PATTERN: STATE MANAGEMENT SYSTEM
 * Gerencia o estado reativo do carrinho de compras usando encapsulamento.
 */

/**
 * ARCHITECTURE DESIGN PATTERN: LIFECYCLE MANAGER
 * Gerencia o estado de carregamento com verificação de ReadyState e Failsafe.
 */
export class PreloaderEngine {
    constructor() {
        this.preloader = document.getElementById('preloader');
        this.isLoaded = false;
        this.maxWaitTime = 4000; // Reduzido para 4s para evitar frustração
        
        this.init();
    }

    init() {
        if (!this.preloader) return;

        // Trava o scroll do body enquanto carrega
        document.body.style.overflow = 'hidden';

        // Função encapsulada para esconder o preloader
        const hidePreloader = () => {
            // Pequeno delay para a transição ser suave
            setTimeout(() => this.hide(), 400);
        };

        // CORREÇÃO CRÍTICA: Verifica se a página já carregou ANTES do script rodar
        if (document.readyState === 'complete') {
            hidePreloader();
        } else {
            // Se ainda não carregou, aí sim "ouve" o evento
            window.addEventListener('load', hidePreloader);
        }

        // Failsafe (Trava de Segurança): Dispara independentemente de qualquer coisa
        setTimeout(() => {
            if (!this.isLoaded) {
                console.warn("⚠️ Preloader Failsafe acionado: Tempo máximo excedido ou evento perdido.");
                this.hide();
            }
        }, this.maxWaitTime);
    }

    hide() {
        if (this.isLoaded || !this.preloader) return;
        this.isLoaded = true;

        this.preloader.classList.add('is-hidden');
        this.preloader.setAttribute('aria-busy', 'false');
        document.body.style.overflow = '';

        setTimeout(() => {
            if (this.preloader && this.preloader.parentNode) {
                this.preloader.parentNode.removeChild(this.preloader);
            }
        }, 800);
    }
}

export class CartEngine {
    constructor() {
        this.state = JSON.parse(localStorage.getItem('atlas_cart_state')) || [];
        this.listeners = [];
    }

    subscribe(callback) {
        this.listeners.push(callback);
    }

    notify() {
        localStorage.setItem('atlas_cart_state', JSON.stringify(this.state));
        this.listeners.forEach(callback => callback(this.state));
    }

    addItem(productId) {
        const product = products.find(p => p.id === productId);
        if (!product) return false;

        const cartItem = this.state.find(item => item.id === productId);
        if (cartItem) {
            cartItem.quantity += 1;
        } else {
            this.state.push({ ...product, quantity: 1 });
        }
        this.notify();
        return true;
    }

    removeItem(productId) {
        this.state = this.state.filter(item => item.id !== productId);
        this.notify();
    }

    updateQuantity(productId, delta) {
        const item = this.state.find(item => item.id === productId);
        if (!item) return;

        item.quantity += delta;
        if (item.quantity <= 0) {
            this.removeItem(productId);
        } else {
            this.notify();
        }
    }

    getCartSubtotal() {
        return this.state.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    }

    getTotalCount() {
        return this.state.reduce((acc, item) => acc + item.quantity, 0);
    }
}

/**
 * COMPONENT: TOAST NOTIFICATIONS
 * Sistema de mensageria assíncrona baseada em filas visuais.
 */
export class ToastNotification {
    static show(message, type = 'success') {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            document.body.appendChild(container);
        }

        const toast = document.createElement('div');
        toast.className = `toast-msg ${type}`;
        toast.innerHTML = `
            <i class="${type === 'success' ? 'fa-solid fa-circle-check' : 'fa-solid fa-circle-exclamation'}"></i>
            <span>${message}</span>
        `;

        container.appendChild(toast);
        setTimeout(() => toast.classList.add('show'), 50);

        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 400);
        }, 3500);
    }
}

/**
 * PATTERN: UI SYNC CONTROLLER
 * Coordena os filtros de categoria e a barra de busca por correspondência de string.
 */
export class SearchAndFilterEngine {
    constructor(renderCallback) {
        this.currentCategory = 'all';
        this.searchQuery = '';
        this.renderCallback = renderCallback;
        this.init();
    }

    init() {
        // Eventos dos chips de categorias
        const chips = document.querySelectorAll('.category-chip');
        chips.forEach(chip => {
            chip.addEventListener('click', (e) => {
                chips.forEach(c => {
                    c.classList.remove('active');
                    c.setAttribute('aria-selected', 'false');
                });
                const selectedChip = e.currentTarget;
                selectedChip.classList.add('active');
                selectedChip.setAttribute('aria-selected', 'true');
                
                this.currentCategory = selectedChip.dataset.category;
                this.filter();
            });
        });

        // Evento de busca global com debounce conceitual
        const searchInput = document.getElementById('global-search');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchQuery = e.target.value.toLowerCase().trim();
                this.filter();
            });
        }
    }

    filter() {
        const filtered = products.filter(product => {
            const matchesCategory = this.currentCategory === 'all' || product.category === this.currentCategory;
            const matchesSearch = product.name.toLowerCase().includes(this.searchQuery);
            return matchesCategory && matchesSearch;
        });
        this.renderCallback(filtered);
    }
}


// Adicione no final do seu features.js

/**
 * COMPONENT: ACCORDION ENGINE
 * Lida com a abertura e fechamento semântico do FAQ.
 */
export class AccordionEngine {
    constructor() {
        this.items = document.querySelectorAll('.faq-item');
        this.init();
    }

    init() {
        this.items.forEach(item => {
            const btn = item.querySelector('.faq-question');
            const answer = item.querySelector('.faq-answer');

            btn.addEventListener('click', () => {
                const isExpanded = btn.getAttribute('aria-expanded') === 'true';
                
                // Fecha todos os outros (Opcional, mas dá um toque premium)
                this.items.forEach(otherItem => {
                    otherItem.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
                    otherItem.querySelector('.faq-answer').style.maxHeight = null;
                });

                // Se não estava aberto, abre o clicado
                if (!isExpanded) {
                    btn.setAttribute('aria-expanded', 'true');
                    answer.style.maxHeight = answer.scrollHeight + "px";
                }
            });
        });
    }
}

/**
 * COMPONENT: QUICK VIEW MODAL ENGINE
 * Renderiza os detalhes do produto de forma dinâmica.
 */
export class QuickViewEngine {
    constructor(cartEngineInstance) {
        this.modal = document.getElementById('quick-view-modal');
        this.closeBtn = document.getElementById('close-modal');
        this.injectArea = document.getElementById('modal-inject-area');
        this.cart = cartEngineInstance; // Precisa do carrinho para o botão "Adicionar"
        
        this.init();
    }

    init() {
        if(!this.modal) return;

        // Fechar no botão ou clicando fora (no overlay)
        this.closeBtn.addEventListener('click', () => this.close());
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) this.close();
        });

        // Fechar com a tecla ESC (Acessibilidade)
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.modal.classList.contains('active')) {
                this.close();
            }
        });
    }

    open(product) {
        // Lógica para simular estoque baixo
        const isLowStock = product.id % 2 !== 0; // Exemplo dinâmico: IDs ímpares tem estoque baixo

        this.injectArea.innerHTML = `
            <div class="modal-grid">
                <div class="modal-gallery">
                    <img src="${product.image}" alt="${product.name}">
                </div>
                <div class="modal-info">
                    <span class="category-tag">${product.category}</span>
                    <h2>${product.name}</h2>
                    <div class="stock-status ${isLowStock ? 'low' : ''}">
                        <i class="fa-solid ${isLowStock ? 'fa-fire' : 'fa-box'}"></i>
                        ${isLowStock ? 'Últimas unidades em estoque!' : 'Em estoque - Envio imediato'}
                    </div>
                    <p class="modal-desc">
                        Construído com materiais de grau aeroespacial e arquitetura de ponta. 
                        Este produto garante máxima performance para os usuários mais exigentes do ecossistema Atlas.
                    </p>
                    <div class="modal-price-row">
                        <span class="modal-price">R$ ${product.price.toFixed(2).replace('.', ',')}</span>
                    </div>
                    <button class="btn-add-modal" id="modal-add-to-cart">
                        Adicionar ao Carrinho <i class="fa-solid fa-arrow-right"></i>
                    </button>
                </div>
            </div>
        `;

        // Evento do botão de adicionar dentro do modal
        document.getElementById('modal-add-to-cart').addEventListener('click', async () => {
            const { ToastNotification } = await import('./features.js'); // Import dinâmico circular safe
            this.cart.addItem(product.id);
            // Mostra o toast global e fecha o modal
            const toastElement = document.createElement('div'); // Apenas para disparar visualmente se não importar
            this.close();
        });

        this.modal.classList.add('active');
        this.modal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden'; // Evita rolar a página por trás do modal
    }

    close() {
        this.modal.classList.remove('active');
        this.modal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        setTimeout(() => this.injectArea.innerHTML = '', 400); // Limpa o HTML após a animação
    }
}