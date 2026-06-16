import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, collection, doc, setDoc, updateDoc, query, where, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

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

// ==========================================
// 1. BASE DE DADOS NACIONAL / ESTADUAL
// ==========================================
const hierarquiaIgrejas = {
    "VENDA NOVA": { "CEU AZUL": [], "ESPERANCA": [], "FORTALEZA": [], "LAGOA SANTA": [], "MANTIQUEIRA": [], "PARAUNA": [], "RIBEIRAO DAS NEVES": [], "SANTA LUZIA BH": [], "SAO BENEDITO": [], "VENDA NOVA": [], "VESPASIANO": [], "VILA ESPORTIVA": [] },
    "VARGINHA": { "ALFENAS": [], "ANDRADAS": [], "EXTREMA": [], "GUAXUPE": [], "ITAJUBA": [], "LAVRAS": [], "PASSOS": [], "POCOS DE CALDAS": [], "POUSO ALEGRE": [], "SAO LOURENCO": [], "SAO SEBASTIAO DO PARAISO": [], "TRES CORACOES": [], "TRES PONTAS": [], "VARGINHA": [] },
    "UBERLANDIA": { "ARAGUARI": [], "BURITIS": [], "ITUIUTABA": [], "JOAO PINHEIRO": [], "LUIZOTE": [], "PARACATU": [], "PATOS DE MINAS": [], "PATROCINIO": [], "PLANALTO": [], "UBERLANDIA": [], "UNAI": [] },
    "UBERABA": { "ARAXA": [], "FRUTAL": [], "ITURAMA": [], "PACAEMBU": [], "SAO GOTARDO": [], "UBERABA": [] },
    "UBÁ": { "ALEM PARAIBA": [], "CATAGUASES": [], "MURIAE": [], "PONTE NOVA": [], "UBA": [], "VICOSA": [], "VISCONDE DO RIO BRANCO": [] },
    "TEOFILO OTONI": { "ALMENARA": [], "ARACUAI": [], "MALACACHETA": [], "NANUQUE": [], "TEOFILO OTONI": [] },
    "SETE LAGOAS": { "CURVELO": [], "DIAMANTINA": [], "MATOZINHOS": [], "PEDRO LEOPOLDO": [], "SETE LAGOAS": [] },
    "MONTES CLAROS": { "JANAUBA": [], "JANUARIA": [], "MARACANA": [], "MONTES CLAROS": [], "PIRAPORA": [], "SAO FRANCISCO": [] },
    "ITABIRA": { "BARAO DE COCAIS": [], "GUANHAES": [], "ITABIRA": [], "JOAO MONLEVADE": [] },
    "GOVERNADOR VALADARES": { "CARATINGA": [], "CORONEL FABRICIANO": [], "GOVERNADOR VALADARES": [], "IPATINGA": [], "MANHUACU": [] },
    "JUIZ DE FORA": { "BENFICA": [], "JOQUEI CLUBE": [], "JUIZ DE FORA": [], "SANTA LUZIA JF": [] },
    "ELDORADO": { "ALVORADA": [], "ELDORADO": [], "FLORENCA": [], "INDUSTRIAL": [], "LAGUNA": [], "NOVA CONTAGEM": [], "NOVO PROGRESSO": [], "PETROLANDIA": [], "PINDORAMA": [], "SAO FRANCISCO DAS NEVES": [], "VENEZA": [] },
    "DIVINOPOLIS": { "ABAETE": [], "DIVINOPOLIS": [], "FORMIGA": [], "ITAUNA": [], "NOVA SERRANA": [], "OLIVEIRA": [], "PARA DE MINAS": [] },
    "CONSELHEIRO LAFAIETE": { "BARBACENA": [], "CONSELHEIRO LAFAIETE": [], "MARIANA": [] },
    "BETIM": { "BETIM": [], "CITROLANDIA": [], "IGARAPE": [], "JARDIM ALTEROSA": [], "JARDIM TERESOPOLIS": [], "MATEUS LEME": [], "PTB": [], "SARZEDO": [] },
    "BELO HORIZONTE": { "AMAZONAS": [], "BARREIRO": [], "BARROCA": [], "CAETES": [], "CRISTIANO MACHADO": [], "GOIANIA": [], "GUARANI": [], "IBIRITE": [], "ITABIRITO": [], "JATOBA": [], "NOVA LIMA": [], "PADRE EUSTAQUIO": [], "PEDRA AZUL": [], "RIO DE JANEIRO": [], "SABARA": [], "SAO CRISTOVAO": [], "SAO GABRIEL": [], "SÃO GABRIEL": [], "SAVASSI": [], "VALE DO JATOBA": [] },
    "CATEDRAL": { "CATEDRAL": [] }
};

const dicionarioAcessos = {
    "VENDANOVA": "VENDA NOVA", "MONTESCLAROS": "MONTES CLAROS", "VARGINHA": "VARGINHA", "UBERLANDIA": "UBERLANDIA", "UBERABA": "UBERABA", "UBA": "UBÁ", "TEOFILOOTONI": "TEOFILO OTONI", "SETELAGOAS": "SETE LAGOAS", "ITABIRA": "ITABIRA", "GOVERNADORVALADARES": "GOVERNADOR VALADARES", "JUIZDEFORA": "JUIZ DE FORA", "ELDORADO": "ELDORADO", "DIVINOPOLIS": "DIVINOPOLIS", "CONSELHEIROLAFAIETE": "CONSELHEIRO LAFAIETE", "BETIM": "BETIM", "BELOHORIZONTE": "BELO HORIZONTE", "CATEDRAL": "CATEDRAL"
};

const nomesMateriais = {
    'cartelas': 'Cartelas EBI'
};

let blocoAtivo = null;
let registrosDesignados = []; 
let editandoIndex = -1; 

document.getElementById('btn-entrar').addEventListener('click', async (e) => {
    e.preventDefault();
    const acessoBruto = document.getElementById('email-login').value.replace(/\s+/g, '').toUpperCase();
    
    if (acessoBruto === "ADMIN") {
        window.location.href = "admin.html";
        return;
    }

    blocoAtivo = dicionarioAcessos[acessoBruto];

    if (blocoAtivo && hierarquiaIgrejas[blocoAtivo]) {
        const btnEntrar = document.getElementById('btn-entrar');
        btnEntrar.disabled = true;
        btnEntrar.textContent = "Carregando...";

        try {
            registrosDesignados = [];

            const q = query(collection(db, "distribuicoes"), where("bloco", "==", blocoAtivo));
            const querySnapshot = await getDocs(q);
            
            querySnapshot.forEach((docSnap) => {
                const data = docSnap.data();
                registrosDesignados.push({
                    regiao: data.regiao,
                    igreja: data.igreja || "GERAL",
                    materiais: data.materiais || { cartelas: data.livros?.cartelas || 0 },
                    docId: docSnap.id
                });
            });

            document.getElementById('login-section').style.display = 'none';
            document.getElementById('form-section').style.display = 'block';
            document.getElementById('titulo-modal').textContent = `Pedidos Registrados (${blocoAtivo})`;

            carregarRegioes(blocoAtivo);
        } catch (error) {
            console.error("Erro ao carregar dados:", error);
            alert("Erro ao conectar com o banco de dados.");
        } finally {
            btnEntrar.disabled = false;
            btnEntrar.textContent = "Entrar";
        }
    } else {
        alert("Acesso não reconhecido ou bloco não configurado.");
    }
});

const seletorRegiao = document.getElementById('seletor-regiao');

function carregarRegioes(bloco) {
    seletorRegiao.innerHTML = '<option value="">Selecione a Região...</option>';
    seletorRegiao.disabled = false;
    Object.keys(hierarquiaIgrejas[bloco]).forEach(regiao => seletorRegiao.add(new Option(regiao, regiao)));
}

document.getElementById('form-livros').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btnSubmit = document.querySelector('button[type="submit"]');
    const regiao = seletorRegiao.value;
    const igreja = document.getElementById('seletor-igreja').value;
    const qtdCartelas = parseInt(document.getElementById('cartelas').value) || 0;

    const jaExiste = registrosDesignados.some(r => r.regiao === regiao && r.igreja === igreja);
    if (jaExiste) {
        alert("Esta região já possui um registro. Use o botão 'Ver Pedidos Registrados' para editar.");
        return;
    }

    btnSubmit.disabled = true;
    btnSubmit.textContent = "A gravar...";

    try {
        const docId = `${blocoAtivo}_${regiao}_${igreja}`.replace(/[\s\/]+/g, '_');
        const dados = {
            bloco: blocoAtivo,
            regiao: regiao,
            igreja: igreja,
            materiais: { cartelas: qtdCartelas },
            timestamp: serverTimestamp()
        };

        await setDoc(doc(db, "distribuicoes", docId), dados);

        registrosDesignados.push({
            regiao: regiao, 
            igreja: igreja, 
            materiais: { cartelas: qtdCartelas },
            docId: docId
        });

        document.getElementById('form-livros').reset();
        alert("Levantamento registrado com sucesso!");
    } catch (error) {
        console.error("Erro ao gravar: ", error);
        alert("Falha na comunicação com o servidor.");
    } finally {
        btnSubmit.disabled = false;
        btnSubmit.textContent = "Registrar Levantamento";
    }
});

const modal = document.getElementById('modal-painel');
const btnAbrir = document.getElementById('btn-abrir-painel');
const btnFechar = document.querySelector('.close-btn');

btnAbrir.onclick = () => {
    editandoIndex = -1; 
    renderizarPainel();
    modal.style.display = 'block';
}

const buscaIgreja = document.getElementById('busca-igreja');
buscaIgreja.addEventListener('input', (e) => {
    renderizarPainel(e.target.value.toLowerCase());
});

function renderizarPainel(filtro = '') {
    const lista = document.getElementById('lista-registros');
    lista.innerHTML = '';

    if (registrosDesignados.length === 0) {
        lista.innerHTML = '<p>Nenhum pedido registrado ainda.</p>';
        return;
    }

    let encontrouAlgum = false;

    registrosDesignados.forEach((reg, index) => {
        if (filtro && !reg.regiao.toLowerCase().includes(filtro)) return;
        encontrouAlgum = true;
        
        if (index === editandoIndex) {
            lista.innerHTML += `
            <div class="registro-item" style="border-left-color: #ffc107;">
                <div class="registro-header">
                    <div><strong>Região:</strong> ${reg.regiao}</div>
                    <div>
                        <button type="button" class="btn-salvar" onclick="window.salvarEdicao(${index})">Salvar</button>
                        <button type="button" class="btn-cancelar" onclick="window.cancelarEdicao()">Cancelar</button>
                    </div>
                </div>
                <div class="edit-grid">
                    <div class="edit-item">
                        <label>Cartelas EBI</label>
                        <input type="number" id="edit-cartelas" value="${reg.materiais.cartelas}" min="1">
                    </div>
                </div>
            </div>`;
        } else {
            lista.innerHTML += `
            <div class="registro-item">
                <div class="registro-header">
                    <div><strong>Região:</strong> ${reg.regiao} | <strong>Qtd:</strong> ${reg.materiais.cartelas}</div>
                    <button type="button" class="btn-editar" onclick="window.ativarEdicao(${index})">Editar</button>
                </div>
            </div>`;
        }
    });

    if (!encontrouAlgum) {
        lista.innerHTML = '<p>Nenhuma região encontrada na busca.</p>';
    }
}

window.ativarEdicao = (index) => {
    editandoIndex = index;
    renderizarPainel();
};

window.cancelarEdicao = () => {
    editandoIndex = -1;
    renderizarPainel();
};

window.salvarEdicao = async (index) => {
    const reg = registrosDesignados[index];
    const novaQtd = parseInt(document.getElementById('edit-cartelas').value) || 0;

    try {
        const docId = reg.docId;
        await updateDoc(doc(db, "distribuicoes", docId), {
            "materiais.cartelas": novaQtd,
            timestamp: serverTimestamp()
        });

        reg.materiais.cartelas = novaQtd;
        editandoIndex = -1;
        renderizarPainel();
    } catch (error) {
        console.error("Erro ao atualizar: ", error);
        alert("Falha ao editar.");
    }
};

btnFechar.onclick = () => modal.style.display = 'none';
window.onclick = (e) => { if (e.target == modal) modal.style.display = 'none'; }
