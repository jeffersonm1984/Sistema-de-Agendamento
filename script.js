// ---------- CRIAÇÃO DO EVENTO ----------
criarEvento() {
    const nome        = document.getElementById('nomeEvento').value;
    const descricao   = document.getElementById('descricaoEvento').value;
    const data        = document.getElementById('dataEvento').value;
    const hora        = document.getElementById('horaEvento').value;
    const email       = document.getElementById('emailEvento').value;
    const telefone    = document.getElementById('telefoneEvento').value;

    if (!nome || !data || !hora) {
        this.mostrarNotificacao('Preencha nome, data e hora.', 'error');
        return;
    }

    const evento = {
        id: Date.now().toString(),
        nome,
        descricao,
        data,
        hora,
        email,              // ← novo
        telefone,           // ← novo
        linkConfirmacao: this.gerarLinkUnico(),
        confirmacoes: [],
        criadoEm: new Date().toISOString()
    };

    this.eventos.push(evento);
    this.salvarEventos();
    document.getElementById('formEvento').reset();
    this.mostrarNotificacao('Evento criado!', 'success');
    this.renderizarEventos();
    this.atualizarEstatisticas();

    // Envia e-mail com o link e copia o link
    if (email) this.enviarEmailLista(evento);
    this.copiarLink(evento.linkConfirmacao);
}

// ---------- ENVIO DE E-MAIL (lista) ----------
enviarEmailLista(evento) {
    const assunto = `Lista de Confirmações - ${evento.nome}`;
    const corpo = `
Olá! Seu evento "${evento.nome}" foi criado.
Link para confirmações: ${evento.linkConfirmacao}

Você receberá uma cópia no WhatsApp a cada confirmação.
    `;
    // Abre cliente de e-mail padrão
    window.location.href = `mailto:${evento.email}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
}

// ---------- CONFIRMAÇÃO (envia WhatsApp) ----------
confirmarPresenca() {
    const nome        = document.getElementById('nomeConfirmacao').value;
    const sobrenome   = document.getElementById('sobrenomeConfirmacao').value;
    const eventoId    = document.getElementById('formConfirmacao').dataset.eventoId;
    const evento      = this.eventos.find(e => e.id === eventoId);

    if (!nome || !sobrenome) {
        this.mostrarNotificacao('Preencha nome e sobrenome.', 'error');
        return;
    }

    // Evita duplicatas
    const jaConfirmou = evento.confirmacoes.some(c =>
        c.nome.toLowerCase() === nome.toLowerCase() &&
        c.sobrenome.toLowerCase() === sobrenome.toLowerCase()
    );
    if (jaConfirmou) {
        this.mostrarNotificacao('Você já confirmou.', 'warning');
        return;
    }

    // Adiciona confirmação
    const confirmacao = {
        id: Date.now().toString(),
        nome,
        sobrenome,
        confirmadoEm: new Date().toISOString()
    };
    evento.confirmacoes.push(confirmacao);
    this.salvarEventos();

    // Envia WhatsApp se houver telefone
    if (evento.telefone) {
        this.enviarWhatsApp(evento, confirmacao);
    }

    // Mensagem de sucesso
    const mensagem = document.getElementById('mensagemConfirmacao');
    mensagem.innerHTML = `
        <div style="text-align: center;">
            <h3>✅ Presença Confirmada!</h3>
            <p>Obrigado, <strong>${nome} ${sobrenome}</strong>!</p>
            <p style="margin-top: 10px; font-size: 0.9em;">
                O organizador foi notificado.
            </p>
        </div>
    `;
    mensagem.classList.remove('hidden');
    document.getElementById('formConfirmacao').style.display = 'none';

    // Redireciona após 3 segundos
    setTimeout(() => {
        window.location.href = window.location.origin + window.location.pathname;
    }, 3000);
}

// ---------- ENVIO WhatsApp ----------
enviarWhatsApp(evento, confirmacao) {
    const telefone = evento.telefone.replace(/\D/g, ''); // remove tudo que não for dígito
    const mensagem = `🎉 Confirmação recebida!\n\nEvento: ${evento.nome}\nNome: ${confirmacao.nome} ${confirmacao.sobrenome}\nData: ${this.formatarData(evento.data)} ${evento.hora}\\nTotal de confirmados: ${evento.confirmacoes.length}`;
    const url = `https://wa.me/${telefone}?text=${encodeURIComponent(mensagem)}`;
    window.open(url, '_blank');
}

// ---------- FORMATAR DATA ----------
formatarData(dataISO) {
    const data = new Date(dataISO);
    return data.toLocaleDateString('pt-BR');
}

// ---------- SALVAR / RENDERIZAR / ETC. (igual antes) ----------
salvarEventos() {
    localStorage.setItem('eventos', JSON.stringify(this.eventos));
}

renderizarEventos() {
    const container = document.getElementById('listaEventos');
    if (!container) return;
    if (this.eventos.length === 0) {
        container.innerHTML = `<div style="text-align:center;padding:40px;grid-column:1/-1;"><h3 style="color:#718096;">Nenhum evento criado ainda</h3></div>`;
        return;
    }
    container.innerHTML = this.eventos.map(ev => `
        <div class="event-card">
            <div class="event-header">
                <div>
                    <h3 class="event-title">${ev.nome}</h3>
                    <p class="event-date">📅 ${this.formatarData(ev.data)} às ${ev.hora}</p>
                    ${ev.email ? `<p style="font-size:0.85em;color:#48bb78;">📧 ${ev.email}</p>` : ''}
                    ${ev.telefone ? `<p style="font-size:0.85em;color:#48bb78;">📱 ${ev.telefone}</p>` : ''}
                </div>
                <div class="event-stats">
                    <span style="background:rgba(72,187,120,.2);color:#48bb78;padding:5px 10px;border-radius:5px;font-size:0.9em;">✅ ${ev.confirmacoes.length} confirmações</span>
                </div>
            </div>
            ${ev.descricao ? `<p class="event-description">${ev.descricao}</p>` : ''}
            <div class="event-actions">
                <a href="${ev.linkConfirmacao}" target="_blank" class="event-link">🔗 Link de Confirmação</a>
                <button onclick="gestorEventos.copiarLink('${ev.linkConfirmacao}')" class="event-link">📋 Copiar Link</button>
            </div>
        </div>
    `).join('');
}

mostrarNotificacao(msg, tipo = 'success') {
    const notificacao = document.getElementById('notificacao');
    const texto = document.getElementById('notificacaoTexto');
    texto.textContent = msg;
    notificacao.className = `notificacao ${tipo}`;
    notificacao.classList.remove('hidden');
    setTimeout(() => notificacao.classList.add('hidden'), 4000);
}

copiarLink(link) {
    navigator.clipboard.writeText(link).then(() => 
        this.mostrarNotificacao('Link copiado!', 'success')
    ).catch(() => 
        this.mostrarNotificacao(link, 'success')
    );
}

mostrarAba(abaId) {
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(abaId).classList.add('active');
    event.target.classList.add('active');
    if (abaId === 'listar') {
        this.renderizarEventos();
        this.atualizarEstatisticas();
    }
}

atualizarEstatisticas() {
    const total = this.eventos.length;
    const confirmacoes = this.eventos.reduce((s, e) => s + e.confirmacoes.length, 0);
    const elTotal = document.getElementById('totalEventos');
    const elConf = document.getElementById('totalConfirmacoes');
    if (elTotal) elTotal.textContent = total;
    if (elConf) elConf.textContent = confirmacoes;
}