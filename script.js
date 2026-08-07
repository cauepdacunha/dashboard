// --- Tradução dos códigos WMO da Open-Meteo para texto e categoria visual ---
const CODIGOS_CLIMA = {
    0: { texto: "Céu limpo", categoria: "sol" },
    1: { texto: "Poucas nuvens", categoria: "sol" },
    2: { texto: "Parcialmente nublado", categoria: "nuvens" },
    3: { texto: "Nublado", categoria: "nuvens" },
    45: { texto: "Neblina", categoria: "nuvens" },
    48: { texto: "Neblina com geada", categoria: "nuvens" },
    51: { texto: "Garoa fraca", categoria: "chuva" },
    53: { texto: "Garoa moderada", categoria: "chuva" },
    55: { texto: "Garoa forte", categoria: "chuva" },
    61: { texto: "Chuva fraca", categoria: "chuva" },
    63: { texto: "Chuva moderada", categoria: "chuva" },
    65: { texto: "Chuva forte", categoria: "chuva" },
    71: { texto: "Neve fraca", categoria: "neve" },
    73: { texto: "Neve moderada", categoria: "neve" },
    75: { texto: "Neve forte", categoria: "neve" },
    80: { texto: "Pancadas de chuva", categoria: "chuva" },
    81: { texto: "Pancadas de chuva moderadas", categoria: "chuva" },
    82: { texto: "Pancadas de chuva fortes", categoria: "chuva" },
    95: { texto: "Tempestade", categoria: "tempestade" },
    96: { texto: "Tempestade com granizo", categoria: "tempestade" },
    99: { texto: "Tempestade forte com granizo", categoria: "tempestade" }
};

function traduzirClima(codigo) {
    return CODIGOS_CLIMA[codigo] || { texto: "Condição desconhecida", categoria: "nuvens" };
}

// --- Elementos da tela ---
const elStatus = document.querySelector("#mensagem-status");
const elClimaAtual = document.querySelector("#clima-atual");
const elPrevisao = document.querySelector("#previsao");

// 1. Pega a localização do usuário
function pegarLocalizacao() {
    if (!navigator.geolocation) {
        mostrarErro("Geolocalização não suportada nesse navegador.");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        (posicao) => {
            const { latitude, longitude } = posicao.coords;
            buscarClima(latitude, longitude);
            buscarNomeCidade(latitude, longitude);
        },
        (erro) => {
            console.error("Erro ao obter localização:", erro);
            mostrarErro("Não foi possível obter sua localização. Verifique a permissão do navegador.");
        }
    );
}

// 2. Busca o clima na Open-Meteo
async function buscarClima(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=temperature_2m_max,weather_code&timezone=auto`;

    try {
        const resposta = await fetch(url);
        if (!resposta.ok) throw new Error("Falha na resposta da API");

        const dados = await resposta.json();
        atualizarInterface(dados);
        atualizarPrevisao(dados.daily);
        mostrarConteudo();
    } catch (erro) {
        console.error("Erro ao buscar clima:", erro);
        mostrarErro("Não foi possível carregar os dados do clima. Tente novamente mais tarde.");
    }
}

// 3. Busca o nome da cidade (geocoding reverso)
async function buscarNomeCidade(lat, lon) {
    const url = `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${lat}&longitude=${lon}&language=pt`;

    try {
        const resposta = await fetch(url);
        const dados = await resposta.json();
        const cidade = dados.results?.[0]?.name || "Local desconhecido";
        document.querySelector(".cidade").textContent = cidade;
    } catch (erro) {
        console.error("Erro ao buscar cidade:", erro);
    }
}

// 4. Atualiza a interface com os dados do clima atual
function atualizarInterface(dados) {
    const temperaturaAtual = dados.current.temperature_2m;
    const codigoClima = dados.current.weather_code;
    const { texto, categoria } = traduzirClima(codigoClima);

    document.querySelector(".temperatura").textContent = `${temperaturaAtual}°C`;
    document.querySelector(".condicao").textContent = texto;

    aplicarFundo(categoria);
}

// 5. Gera os cards de previsão dinamicamente
function atualizarPrevisao(daily) {
    const lista = document.querySelector(".previsao-lista");
    lista.innerHTML = "";

    const nomesDias = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

    daily.time.forEach((data, indice) => {
        const diaSemana = nomesDias[new Date(data).getDay()];
        const temperaturaMax = daily.temperature_2m_max[indice];

        const card = document.createElement("div");
        card.classList.add("previsao-dia");
        card.innerHTML = `
            <span class="dia">${diaSemana}</span>
            <span class="temp">${temperaturaMax}°C</span>
        `;

        lista.appendChild(card);
    });
}

// 6. Troca a classe de fundo do body e dispara a animação certa
function aplicarFundo(categoria) {
    document.body.className = `clima-${categoria}`;
    limparAnimacoes();

    if (categoria === "chuva" || categoria === "tempestade") {
        criarChuva();
    } else if (categoria === "neve") {
        criarNeve();
    }
}

function limparAnimacoes() {
    document.querySelectorAll(".gota, .floco").forEach((el) => el.remove());
}

function criarChuva() {
    const quantidade = 40;
    for (let i = 0; i < quantidade; i++) {
        const gota = document.createElement("div");
        gota.classList.add("gota");
        gota.style.left = `${Math.random() * 100}vw`;
        gota.style.animationDuration = `${0.4 + Math.random() * 0.4}s`;
        gota.style.animationDelay = `${Math.random() * 2}s`;
        document.body.appendChild(gota);
    }
}

function criarNeve() {
    const quantidade = 30;
    for (let i = 0; i < quantidade; i++) {
        const floco = document.createElement("div");
        floco.classList.add("floco");
        const tamanho = 3 + Math.random() * 4;
        floco.style.width = `${tamanho}px`;
        floco.style.height = `${tamanho}px`;
        floco.style.left = `${Math.random() * 100}vw`;
        floco.style.animationDuration = `${4 + Math.random() * 4}s`;
        floco.style.animationDelay = `${Math.random() * 5}s`;
        document.body.appendChild(floco);
    }
}

// --- Controle de estado da tela (loading / erro / conteúdo) ---
function mostrarConteudo() {
    elStatus.hidden = true;
    elClimaAtual.hidden = false;
    elPrevisao.hidden = false;
}

function mostrarErro(mensagem) {
    elStatus.hidden = false;
    elStatus.textContent = mensagem;
    elStatus.classList.add("erro");
    elClimaAtual.hidden = true;
    elPrevisao.hidden = true;
}

// Inicia tudo
pegarLocalizacao();
