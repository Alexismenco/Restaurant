document.addEventListener('DOMContentLoaded', () => {

    const WEBHOOK_URL = 'https://devwebhookn8n.zeuspro.fun/webhook/d45e9d76-d984-4d44-a469-de62e3ba1bd5';

    const menuContainer = document.getElementById('menu-container');
    const resumenPedidoDiv = document.getElementById('resumen-pedido');
    const totalPedidoSpan = document.getElementById('total-pedido');
    const orderForm = document.getElementById('order-form');
    const tipoPedidoRadios = document.querySelectorAll('input[name="tipo_pedido"]');
    const direccionGroup = document.getElementById('direccion-group');
    const submitBtn = document.getElementById('submit-btn');

    let pedido = [];

    // --- NUEVA FUNCIÓN PARA CARGAR EL MENÚ DESDE JSON ---
    const cargarMenu = async () => {
        try {
            const response = await fetch('menu.json');
            if (!response.ok) {
                throw new Error('No se pudo cargar el menú.');
            }
            const menuCategorias = await response.json();
            
            menuContainer.innerHTML = ''; // Limpiar contenedor
            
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
            menuContainer.innerHTML = '<p style="color: red; text-align: center;">Error al cargar el menú. Por favor, intente más tarde.</p>';
            console.error(error);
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

    // --- MANEJO DE CLICS EN LOS BOTONES "AGREGAR" ---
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
            alert('Tu pedido está vacío. Por favor, agrega al menos un producto.');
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
            total: total.toLocaleString('es-CL'),
            fecha_pedido: new Date().toISOString()
        };

        try {
            const response = await fetch(WEBHOOK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dataToSend)
            });

            if (response.ok) {
                submitBtn.style.backgroundColor = '#28a745';
                submitBtn.textContent = '¡Pedido Enviado con Éxito!';
                alert('¡Gracias por tu pedido! Nos pondremos en contacto contigo pronto.');
                orderForm.reset();
                pedido = [];
                actualizarResumen();
                setTimeout(() => {
                    submitBtn.style.backgroundColor = '';
                    submitBtn.textContent = 'Enviar Pedido';
                    submitBtn.disabled = false;
                }, 5000);
            } else {
                throw new Error('La respuesta del servidor no fue exitosa.');
            }
        } catch (error) {
            console.error('Error al enviar el pedido:', error);
            submitBtn.style.backgroundColor = '#dc3545';
            submitBtn.textContent = 'Error al Enviar. Intenta de nuevo.';
            alert('Hubo un problema al enviar tu pedido. Por favor, inténtalo de nuevo más tarde.');
            setTimeout(() => {
                submitBtn.style.backgroundColor = '';
                submitBtn.textContent = 'Enviar Pedido';
                submitBtn.disabled = false;
            }, 5000);
        }
    });

    // Iniciar la carga del menú al cargar la página
    cargarMenu();
});