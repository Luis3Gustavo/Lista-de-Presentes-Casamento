const API_URL = "https://sheetdb.io/api/v1/u1wlzy3y54ge6"; 

const PASTA_IMAGENS = "./imagens/"; 
const IMAGEM_PADRAO = "./imagens/sem-foto.jpg"; 

const listaContainer = document.getElementById('lista-presentes');
const loadingElement = document.getElementById('loading');

const modalOverlay = document.getElementById('modal-overlay');
const modalEtapaForm = document.getElementById('modal-etapa-form');
const modalEtapaSucesso = document.getElementById('modal-etapa-sucesso');
const modalNomePresente = document.getElementById('modal-nome-presente');
const inputNomeConvidado = document.getElementById('input-nome-convidado');
const erroNome = document.getElementById('erro-nome');
const btnCancelarModal = document.getElementById('btn-cancelar-modal');
const btnConfirmarModal = document.getElementById('btn-confirmar-modal');
const textoSucesso = document.getElementById('texto-sucesso');
const btnFecharSucesso = document.getElementById('btn-fechar-sucesso');

const btnTema = document.getElementById('btn-tema');
const iconeTema = document.getElementById('icone-tema');
const textoTema = document.getElementById('texto-tema');

let presenteSelecionado = null;

function inicializarTema() {
    const temaSalvo = localStorage.getItem('tema-casamento');
    if (temaSalvo === 'escuro') {
        document.body.classList.add('dark-mode');
        iconeTema.textContent = '☀';
        textoTema.textContent = 'Modo Claro';
    }
}

function alternarTema() {
    const isDark = document.body.classList.toggle('dark-mode');
    if (isDark) {
        iconeTema.textContent = '☀';
        textoTema.textContent = 'Modo Claro';
        localStorage.setItem('tema-casamento', 'escuro');
    } else {
        iconeTema.textContent = '☾';
        textoTema.textContent = 'Modo Escuro';
        localStorage.setItem('tema-casamento', 'claro');
    }
}

async function carregarPresentes() {
    try {
        const resposta = await fetch(API_URL);
        const presentes = await resposta.json();
        
        listaContainer.innerHTML = '';
        
        presentes.forEach(item => {
            const card = document.createElement('div');
            card.className = "presente-card";
            
            const jaReservado = item.status && item.status.toLowerCase().trim() === 'reservado';
            
            let imagemUrl = IMAGEM_PADRAO;
            if (item.imagem && item.imagem.trim() !== "") {
                const valorImagem = item.imagem.trim();
                if (valorImagem.startsWith('http://') || valorImagem.startsWith('https://')) {
                    imagemUrl = valorImagem;
                } else {
                    imagemUrl = `${PASTA_IMAGENS}${valorImagem}`;
                }
            }

            card.innerHTML = `
                <div>
                    <div class="container-imagem">
                        <img 
                            src="${imagemUrl}" 
                            alt="${item.presente}" 
                            class="${jaReservado ? 'reservado-img' : ''}"
                            onerror="this.onerror=null; this.src='${IMAGEM_PADRAO}';"
                        >
                        ${jaReservado ? '<span class="tag-reservado">Reservado</span>' : ''}
                    </div>
                    <div class="titulo-presente">
                        <h3>${item.presente}</h3>
                    </div>
                </div>
                <div class="container-botao"></div>
            `;

            const containerBotao = card.querySelector('.container-botao');
            const botao = document.createElement('button');

            if (jaReservado) {
                botao.disabled = true;
                botao.className = 'btn-indisponivel';
                botao.innerHTML = 'Já Escolhido &hearts;';
            } else {
                botao.className = 'btn-presentear';
                botao.textContent = 'Presentear';
                botao.addEventListener('click', () => abrirModalReserva(item.id, item.presente));
            }

            containerBotao.appendChild(botao);
            listaContainer.appendChild(card);
        });

        loadingElement.classList.add('hidden');
        listaContainer.classList.remove('hidden');

    } catch (er) {
        console.error("Erro ao buscar presentes:", er);
        loadingElement.innerHTML = `<p style="color: #D9534F; font-weight: 400;">Não foi possível carregar a lista. Por favor, tente novamente mais tarde.</p>`;
    }
}

function abrirModalReserva(id, nomePresente) {
    presenteSelecionado = { id, nome: nomePresente };
    
    modalNomePresente.textContent = nomePresente;
    inputNomeConvidado.value = '';
    erroNome.classList.add('hidden');
    btnConfirmarModal.disabled = false;
    btnConfirmarModal.textContent = 'Confirmar Reserva';
    
    modalEtapaForm.classList.remove('hidden');
    modalEtapaSucesso.classList.add('hidden');
    modalOverlay.classList.remove('hidden');
    
    setTimeout(() => inputNomeConvidado.focus(), 100);
}

function fecharModal() {
    modalOverlay.classList.add('hidden');
    presenteSelecionado = null;
}

async function confirmarReserva() {
    if (!presenteSelecionado) return;

    const nomeConvidado = inputNomeConvidado.value.trim();

    if (nomeConvidado === '') {
        erroNome.classList.remove('hidden');
        inputNomeConvidado.focus();
        return;
    }

    erroNome.classList.add('hidden');
    btnConfirmarModal.disabled = true;
    btnConfirmarModal.textContent = 'Reservando...';

    try {
        const resposta = await fetch(`${API_URL}/id/${presenteSelecionado.id}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status: 'reservado',
                "reservado por": nomeConvidado
            })
        });

        if (resposta.ok) {
            textoSucesso.innerHTML = `Muito obrigado, <strong>${nomeConvidado}</strong>! O presente <strong>"${presenteSelecionado.nome}"</strong> foi reservado com sucesso para vocês.`;
            modalEtapaForm.classList.add('hidden');
            modalEtapaSucesso.classList.remove('hidden');
            
            carregarPresentes();
        } else {
            alert("Ocorreu um erro ao reservar o presente. Por favor, tente novamente.");
            btnConfirmarModal.disabled = false;
            btnConfirmarModal.textContent = 'Confirmar Reserva';
        }

    } catch (er) {
        console.error("Erro ao reservar presente:", er);
        alert("Erro de conexão. Verifique sua internet e tente novamente.");
        btnConfirmarModal.disabled = false;
        btnConfirmarModal.textContent = 'Confirmar Reserva';
    }
}

btnTema.addEventListener('click', alternarTema);
btnCancelarModal.addEventListener('click', fecharModal);
btnConfirmarModal.addEventListener('click', confirmarReserva);
btnFecharSucesso.addEventListener('click', fecharModal);

inputNomeConvidado.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        confirmarReserva();
    }
});

modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay && !btnConfirmarModal.disabled) {
        fecharModal();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    inicializarTema();
    carregarPresentes();
});
