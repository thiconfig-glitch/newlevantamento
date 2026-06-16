import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, collection, onSnapshot, query, orderBy, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyDi7RXy9KSagQIrjkjEhKM7g_FZysXrpx0",
    authDomain: "levantamento2026-918f5.firebaseapp.com",
    projectId: "levantamento2026-918f5",
    storageBucket: "levantamento2026-918f5.firebasestorage.app",
    messagingSenderId: "414332716833",
    appId: "1:414332716833:web:9084f88a76e623c6d12060"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let registrosGlobais = [];
const corpoTabela = document.getElementById('corpo-tabela');
const seletorFiltro = document.getElementById('filtro-bloco');

const q = query(collection(db, "distribuicoes"), orderBy("timestamp", "desc"));

onSnapshot(q, (snapshot) => {
    registrosGlobais = [];
    snapshot.forEach((doc) => {
        const data = doc.data();
        registrosGlobais.push({
            id: doc.id,
            timestamp: data.timestamp ? data.timestamp.toDate() : new Date(),
            bloco: data.bloco,
            regiao: data.regiao,
            materiais: data.materiais || { cartelas: data.livros?.cartelas || 0 }
        });
    });
    
    atualizarFiltros();
    renderizarTabela(registrosGlobais);
    calcularKPIs(registrosGlobais);
    atualizarBlocosComRegistro();
}, (error) => {
    console.error("Erro ao ler o banco:", error);
    corpoTabela.innerHTML = '<tr><td colspan="5" style="text-align:center; color:red;">Erro de permissão no Firebase ou aguardando conexão...</td></tr>';
});

window.excluirRegistro = async (id) => {
    if (confirm("Tem certeza que deseja excluir este registro? Essa ação não pode ser desfeita.")) {
        try {
            await deleteDoc(doc(db, "distribuicoes", id));
        } catch (error) {
            console.error("Erro ao excluir:", error);
            alert("Erro ao excluir o registro.");
        }
    }
};

function atualizarBlocosComRegistro() {
    const spanPendentes = document.getElementById('lista-pendentes');
    const blocosComRegistro = [...new Set(registrosGlobais.map(r => r.bloco))];
    
    if (blocosComRegistro.length === 0) {
        spanPendentes.textContent = "Nenhum bloco registrou ainda.";
    } else {
        spanPendentes.textContent = blocosComRegistro.join(' | ');
    }
}

function atualizarFiltros() {
    const blocosUnicos = [...new Set(registrosGlobais.map(r => r.bloco))];
    const valorAtual = seletorFiltro.value;
    
    seletorFiltro.innerHTML = '<option value="TODOS">Todos os Blocos</option>';
    blocosUnicos.forEach(bloco => {
        const option = document.createElement('option');
        option.value = bloco;
        option.textContent = bloco;
        seletorFiltro.appendChild(option);
    });
    
    if (blocosUnicos.includes(valorAtual)) {
        seletorFiltro.value = valorAtual;
    }
}

function renderizarTabela(dados) {
    corpoTabela.innerHTML = '';
    if (dados.length === 0) {
        corpoTabela.innerHTML = '<tr><td colspan="5" style="text-align:center;">Nenhum registo encontrado.</td></tr>';
        return;
    }

    dados.forEach(reg => {
        const dataFormatada = reg.timestamp.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
        const qtd = reg.materiais.cartelas;

        corpoTabela.innerHTML += `
            <tr>
                <td>${dataFormatada}</td>
                <td style="font-weight: bold; color: #0a162d;">${reg.bloco}</td>
                <td>${reg.regiao}</td>
                <td><strong>${qtd}</strong></td>
                <td>
                    <button onclick="excluirRegistro('${reg.id}')" style="background-color: #dc3545; padding: 5px 10px; font-size: 0.8em; text-transform: none; width: auto;">Excluir</button>
                </td>
            </tr>`;
    });
}

function calcularKPIs(dados) {
    let total = 0;
    dados.forEach(reg => {
        total += (reg.materiais.cartelas || 0);
    });

    document.getElementById('kpi-total').textContent = total;

    if (dados.length > 0) {
        const ultimaAcao = dados[0].timestamp.toLocaleTimeString('pt-BR', { timeStyle: 'short' });
        document.getElementById('kpi-ultima-acao').textContent = ultimaAcao;
    } else {
        document.getElementById('kpi-ultima-acao').textContent = "--:--";
    }
}

seletorFiltro.addEventListener('change', (e) => {
    const blocoSelecionado = e.target.value;
    if (blocoSelecionado === "TODOS") {
        renderizarTabela(registrosGlobais);
        calcularKPIs(registrosGlobais);
    } else {
        const dadosFiltrados = registrosGlobais.filter(r => r.bloco === blocoSelecionado);
        renderizarTabela(dadosFiltrados);
        calcularKPIs(dadosFiltrados);
    }
});

document.getElementById('btn-exportar').addEventListener('click', () => {
    const blocoSelecionado = seletorFiltro.value;
    let dadosParaExportar = [...registrosGlobais];
    
    if (blocoSelecionado !== "TODOS") {
        dadosParaExportar = dadosParaExportar.filter(r => r.bloco === blocoSelecionado);
    }

    if (dadosParaExportar.length === 0) {
        alert("Não há dados para exportar.");
        return;
    }

    dadosParaExportar.sort((a, b) => a.bloco.localeCompare(b.bloco));

    let csvContent = `LEVANTAMENTO DE CARTELAS EBI 2026\n`;
    csvContent += `Bloco;Regiao;Quantidade;Data/Hora\n`;

    let totalGeral = 0;

    dadosParaExportar.forEach(reg => {
        const dataFormatada = reg.timestamp.toLocaleString('pt-BR');
        csvContent += `${reg.bloco};${reg.regiao};${reg.materiais.cartelas};${dataFormatada}\n`;
        totalGeral += reg.materiais.cartelas;
    });

    csvContent += `\nTOTAL GERAL;;${totalGeral};\n`;

    const bom = "\uFEFF";
    const blob = new Blob([bom + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    const dataIso = new Date().toISOString().slice(0,10);
    a.download = `levantamento_cartelas_${blocoSelecionado.toLowerCase().replace(/ /g, '_')}_${dataIso}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
});
