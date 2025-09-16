document.addEventListener('DOMContentLoaded', () => {
    
    // --- CONSTANTES Y CONFIGURACIÓN ---
    const WEBHOOK_URL = 'https://devwebhookn8n.zeuspro.fun/webhook/d45e9d76-d984-4d44-a469-de62e3ba1bd5';
    const R_CONFIG = window.config || { nombre: "Restaurant", subtitulo: "Comida deliciosa." };

    // --- SELECCIÓN DE ELEMENTOS DEL DOM ---
    const menuContainer = document.getElementById('menu-container');
    const resumenPedidoDiv = document.getElementById('resumen-pedido');
    const totalPedidoSpan = document.getElementById('total-pedido');
    const orderForm = document.getElementById('order-form');
    const tipoPedidoRadios = document.querySelectorAll('input[name="tipo_pedido"]');
    const direccionGroup = document.getElementById('direccion-group');
    const submitBtn = document.getElementById('submit-btn');
    
    // == NOMBRES ÚNICOS PARA EL MODAL ==
    const modal = document.getElementById('bm-notification-modal');
    const modalCloseBtn = document.getElementById('bm-close-btn');
    const modalIcon = document.getElementById('bm-icon');
    const modalTitle = document.getElementById('bm-title');
    const modalMessage = document.getElementById('bm-message');

    let pedido = [];

    // --- FUNCIÓN DE INICIALIZACIÓN ---
    const inicializarPagina = () => {
        document.title = `${R_CONFIG.nombre} - Restaurant & Despacho`;
        document.getElementById('nombre-restaurante-hero').textContent = R_CONFIG.nombre;
        document.getElementById('subtitulo-restaurante-hero').textContent = R_CONFIG.subtitulo;
        document.getElementById('nombre-restaurante').textContent = R_CONFIG.nombre;
        document.getElementById('subtitulo-restaurante').textContent = R_CONFIG.subtitulo;
        document.getElementById('footer-copyright').innerHTML = `&copy; ${new Date().getFullYear()} ${R_CONFIG.nombre}. Todos los derechos reservados.`;
    };

    // --- LÓGICA DEL MODAL (CON NOMBRES ÚNICOS) ---
    const showModal = (title, message, type = 'success') => {
        modalTitle.textContent = title;
        modalMessage.textContent = message;
        modalIcon.innerHTML = type === 'success' ? '✓' : '!';
        modalIcon.className = type;
        modal.classList.remove('bm-hidden'); // Usa la nueva clase
    };
    const hideModal = () => {
        modal.classList.add('bm-hidden'); // Usa la nueva clase
    };

    // --- LÓGICA DEL MENÚ Y PEDIDO ---
    const cargarMenu = async () => {
        try {
            const response = await fetch('menu.json');
            if (!response.ok) throw new Error('No se pudo cargar el menú.');
            const menuCategorias = await response.json();
            
            menuContainer.innerHTML = '';
            
            menuCategorias.forEach(categoria => {
                const categoriaHtml = `
                    <div class="menu-category">
                        <h3>${categoria.categoria}</h3>
                        ${categoria.items.map(item => `
                            <div class="menu-item">
                                <div>
                                    <h4>${item.nombre}</h4>
                                    <p>${item.descripcion}</p>
                                </div>
                                <div class="item-price-action">
                                    <span class="price">$${item.precio.toLocaleString('es-CL')}</span>
                                    <button class="add-btn" data-name="${item.nombre}" data-price="${item.precio}">Agregar</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
                menuContainer.innerHTML += categoriaHtml;
            });
        } catch (error) {
            console.error(error);
            menuContainer.innerHTML = '<p style="color: red; text-align: center;">Error al cargar el menú. Por favor, intente más tarde.</p>';
        }
    };
    
    const actualizarResumen = () => {
        if (pedido.length === 0) {
            resumenPedidoDiv.innerHTML = '<p>Aún no has agregado nada.</p>';
            totalPedidoSpan.textContent = '$0';
            return;
        }
        resumenPedidoDiv.innerHTML = '';
        let total = 0;
        const itemCounts = pedido.reduce((acc, item) => {
            acc[item.name] = (acc[item.name] || 0) + 1;
            return acc;
        }, {});
        const uniqueItems = [...new Map(pedido.map(item => [item.name, item])).values()];
        uniqueItems.forEach(item => {
            const cantidad = itemCounts[item.name];
            const itemElement = document.createElement('p');
            itemElement.textContent = `${cantidad}x ${item.name} - $${(item.price * cantidad).toLocaleString('es-CL')}`;
            resumenPedidoDiv.appendChild(itemElement);
            total += item.price * cantidad;
        });
        totalPedidoSpan.textContent = `$${total.toLocaleString('es-CL')}`;
    };

    // --- EVENT LISTENERS ---
    menuContainer.addEventListener('click', (event) => {
        if (event.target.classList.contains('add-btn')) {
            const button = event.target;
            const name = button.dataset.name;
            const price = parseInt(button.dataset.price);
            pedido.push({ name, price });
            actualizarResumen();
        }
    });

    tipoPedidoRadios.forEach(radio => {
        radio.addEventListener('change', (event) => {
            if (event.target.value === 'despacho') {
                direccionGroup.classList.remove('hidden');
                document.getElementById('direccion').required = true;
            } else {
                direccionGroup.classList.add('hidden');
                document.getElementById('direccion').required = false;
            }
        });
    });

    orderForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (pedido.length === 0) {
            showModal('Pedido Vacío', 'Por favor, agrega al menos un producto a tu pedido.', 'error');
            return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando...';
        const formData = new FormData(orderForm);
        const total = pedido.reduce((sum, item) => sum + item.price, 0);
        const dataToSend = {
            nombre: formData.get('nombre'),
            whatsapp: formData.get('whatsapp'),
            tipo_pedido: formData.get('tipo_pedido'),
            direccion: formData.get('direccion') || 'No aplica',
            pedido: pedido.map(item => `${item.name} ($${item.price.toLocaleString('es-CL')})`),
            total: `$${total.toLocaleString('es-CL')}`,
            fecha_pedido: new Date().toISOString()
        };
        try {
            const response = await fetch(WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dataToSend)
            });
            if (response.ok) {
                showModal('¡Pedido Enviado!', 'Gracias por tu pedido. Nos contactaremos contigo para confirmar.', 'success');
                orderForm.reset();
                pedido = [];
                actualizarResumen();
                direccionGroup.classList.add('hidden');
            } else {
                throw new Error('La respuesta del servidor no fue exitosa.');
            }
        } catch (error) {
            console.error('Error al enviar el pedido:', error);
            showModal('Error en el Envío', 'Hubo un problema al procesar tu pedido. Inténtalo de nuevo.', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Enviar Pedido';
        }
    });

    modalCloseBtn.addEventListener('click', hideModal);
    modal.addEventListener('click', (event) => {
        if (event.target === modal) {
            hideModal();
        }
    });

    // --- EJECUCIÓN INICIAL ---
    inicializarPagina();
    cargarMenu();
});