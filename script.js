const CHAVE_PIX_CNPJ = "59268990000196";
const NOME_RECEBEDOR_PIX = "ALLYSSON C DOS SANTOS";
const CIDADE_RECEBEDOR_PIX = "LONDRINA";

let orcamentos = JSON.parse(localStorage.getItem("matiazzi-orcamentos")) || [];

const formCliente = document.getElementById("form-cliente");

const menuFinanceiro = document.getElementById("menu-financeiro");
const areaFinanceiro = document.getElementById("area-financeiro");
const menuCobrancas = document.getElementById("menu-cobrancas");
const areaCobrancas = document.getElementById("area-cobrancas");
const menuOrcamentos = document.getElementById("menu-orcamentos");
const areaOrcamentos = document.getElementById("area-orcamentos");

let clientes = JSON.parse(localStorage.getItem("matiazzi-clientes")) || [];
let agendamentos = JSON.parse(localStorage.getItem("matiazzi-agendamentos")) || [];
let despesas = JSON.parse(localStorage.getItem("matiazzi-despesas")) || [];
document.getElementById("form-despesa").addEventListener("submit", async function(event) {
    event.preventDefault();

    const categoria = document.getElementById("categoria-despesa").value;
    const valor = Number(document.getElementById("valor-despesa").value);
    const data = document.getElementById("data-despesa").value;

    if (!categoria || !data || !Number.isFinite(valor) || valor <= 0) {
        alert("Preencha todos os campos corretamente.");
        return;
    }

    const { data: sessaoData, error: erroSessao } =
    await window.supabaseClient.auth.getSession();

if (erroSessao || !sessaoData.session) {
    alert("Sua sessão expirou. Faça login novamente.");
    return;
}

const { data: despesaSalva, error } = await window.supabaseClient
    .from("despesas")
    .insert({
        usuario_id: sessaoData.session.user.id,
        categoria: categoria,
        valor: valor,
        data: data
    })
    .select()
    .single();

if (error) {
    console.error("Erro ao salvar despesa no Supabase:", error);
    alert("Não foi possível salvar a despesa na nuvem.");
    return;
}

despesas.push({
    id_supabase: despesaSalva.id,
    categoria: categoria,
    valor: valor,
    data: despesaSalva.data
});

    localStorage.setItem(
        "matiazzi-despesas",
        JSON.stringify(despesas)
    );

    this.reset();

    mostrarDespesas();
    atualizarResumoDespesas();
});
function atualizarDesempenhoClientes() {
    const total = clientes.length;

    const semanais = clientes.filter(
        cliente => cliente.tipo === "Semanal"
    ).length;

    const mensais = clientes.filter(
        cliente => cliente.tipo === "Mensal"
    ).length;

    const aCada45Dias = clientes.filter(
        cliente => cliente.tipo === "A cada 45 dias"
    ).length;

    const avulsos = clientes.filter(
        cliente => cliente.tipo === "Avulso"
    ).length;

    document.getElementById("desempenho-total").textContent = total;
    document.getElementById("desempenho-semanal").textContent = semanais;
    document.getElementById("desempenho-mensal").textContent = mensais;
    document.getElementById("desempenho-45-dias").textContent = aCada45Dias;
    document.getElementById("desempenho-avulso").textContent = avulsos;
}
function mostrarClientes() {
    const lista = document.getElementById("lista-clientes");

    lista.innerHTML = "<h3>Clientes cadastrados</h3>";

    document.getElementById("total-clientes").textContent = clientes.length;
    atualizarDesempenhoClientes();

    clientes.forEach((cliente, indice) => {
        lista.innerHTML += `
            <div class="card" style="margin-top: 15px;">
                <h3>${cliente.nome}</h3>
                <p>Telefone: ${cliente.telefone}</p>
                <p>Endereço: ${cliente.endereco || "Não informado"}</p>
                <p>Atendimento: ${cliente.tipo}</p>
                <p>Valor: R$ ${Number(cliente.valor).toFixed(2).replace(".", ",")}</p>

                <button onclick="editarCliente(${indice})">
                    Editar
                </button>

                <button onclick="excluirCliente(${indice})">
                    Excluir cliente
                </button>
            </div>
        `;
    });
}


formCliente.addEventListener("submit", async function(event) {
    event.preventDefault();

    const { data: sessaoData, error: erroSessao } =
        await window.supabaseClient.auth.getSession();

    if (erroSessao || !sessaoData.session) {
        alert("Sua sessão expirou. Faça login novamente.");
        return;
    }

    const cliente = {
        nome: document.getElementById("nome-cliente").value.trim(),
        telefone: document.getElementById("telefone-cliente").value.trim(),
        endereco: document.getElementById("endereco-cliente").value.trim(),
        tipo: document.getElementById("tipo-cliente").value,
        valor: Number(document.getElementById("valor-cliente").value)
    };

    const { data, error } = await window.supabaseClient
        .from("clientes")
        .insert({
            usuario_id: sessaoData.session.user.id,
            nome: cliente.nome,
            telefone: cliente.telefone,
            endereco: cliente.endereco,
            tipo: cliente.tipo,
            valor: cliente.valor
        })
        .select()
        .single();

    if (error) {
        console.error("Erro ao salvar cliente na nuvem:", error);
        alert("Não foi possível salvar o cliente na nuvem.");
        return;
    }

    cliente.id_supabase = data.id;

    clientes.push(cliente);

    localStorage.setItem("matiazzi-clientes", JSON.stringify(clientes));

    formCliente.reset();

    mostrarClientes();
    atualizarDesempenhoClientes();
    carregarClientesAgendamento();

    alert("Cliente cadastrado e salvo na nuvem com sucesso!");
});

function editarCliente(indice) {
    const cliente = clientes[indice];

    const fundo = document.createElement("div");

    fundo.style.cssText = `
        position: fixed;
        inset: 0;
        background: rgba(10, 25, 17, 0.70);
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 20px;
        z-index: 9999;
        overflow-y: auto;
    `;

    const janela = document.createElement("div");

    janela.style.cssText = `
        background: #ffffff;
        width: 100%;
        max-width: 480px;
        padding: 30px;
        border-radius: 18px;
        box-shadow: 0 15px 50px rgba(0,0,0,0.20);
        font-family: Arial, sans-serif;
        box-sizing: border-box;
    `;

    janela.innerHTML = `
        <h2 style="color:#244b35; margin-top:0;">
            Editar Cliente
        </h2>

        <p style="color:#718078; margin-bottom:25px;">
            Atualize as informações do cliente.
        </p>

        <form id="form-editar-cliente">

            <label>Nome do cliente</label>
            <input id="editar-nome" type="text" required
                style="width:100%; padding:12px; margin:8px 0 18px; box-sizing:border-box; border:1px solid #dce5dd; border-radius:8px;">

            <label>Telefone / WhatsApp</label>
            <input id="editar-telefone" type="text" required
                style="width:100%; padding:12px; margin:8px 0 18px; box-sizing:border-box; border:1px solid #dce5dd; border-radius:8px;">

            <label>Endereço</label>
            <input id="editar-endereco" type="text"
                style="width:100%; padding:12px; margin:8px 0 18px; box-sizing:border-box; border:1px solid #dce5dd; border-radius:8px;">

            <label>Tipo de atendimento</label>
            <select id="editar-tipo" required
                style="width:100%; padding:12px; margin:8px 0 18px; box-sizing:border-box; border:1px solid #dce5dd; border-radius:8px;">
                <option value="Semanal">Semanal</option>
                <option value="Mensal">Mensal</option>
                <option value="A cada 45 dias">A cada 45 dias</option>
                <option value="Avulso">Avulso</option>
            </select>

            <label>Valor do serviço (R$)</label>
            <input id="editar-valor" type="number" min="0" step="0.01" required
                style="width:100%; padding:12px; margin:8px 0 25px; box-sizing:border-box; border:1px solid #dce5dd; border-radius:8px;">

            <div style="display:flex; gap:12px;">
                <button type="submit"
                    style="flex:1; padding:13px; background:#244b35; color:white; border:0; border-radius:9px; font-weight:bold; cursor:pointer;">
                    Salvar alterações
                </button>

                <button type="button" id="cancelar-edicao-cliente"
                    style="flex:1; padding:13px; background:#e9eeea; color:#344b3b; border:0; border-radius:9px; font-weight:bold; cursor:pointer;">
                    Cancelar
                </button>
            </div>

        </form>
    `;

    fundo.appendChild(janela);
    document.body.appendChild(fundo);

    document.getElementById("editar-nome").value = cliente.nome;
    document.getElementById("editar-telefone").value = cliente.telefone;
    document.getElementById("editar-endereco").value = cliente.endereco || "";
    document.getElementById("editar-tipo").value = cliente.tipo;
    document.getElementById("editar-valor").value = cliente.valor;

    document.getElementById("cancelar-edicao-cliente")
        .addEventListener("click", function() {
            fundo.remove();
        });

    document.getElementById("form-editar-cliente")
    .addEventListener("submit", async function(event) {
            event.preventDefault();

            const nome = document.getElementById("editar-nome").value.trim();
            const telefone = document.getElementById("editar-telefone").value.trim();
            const endereco = document.getElementById("editar-endereco").value.trim();
            const tipo = document.getElementById("editar-tipo").value;
            const valor = Number(document.getElementById("editar-valor").value);

            if (!nome || !telefone || !Number.isFinite(valor) || valor < 0) {
                alert("Verifique os dados informados.");
                return;
            }

            
if (cliente.id_supabase) {
    const { error } = await window.supabaseClient
        .from("clientes")
        .update({
            nome: nome,
            telefone: telefone,
            endereco: endereco,
            tipo: tipo,
            valor: valor
        })
        .eq("id", cliente.id_supabase);

    if (error) {
        console.error("Erro ao atualizar cliente no Supabase:", error);
        alert("Não foi possível atualizar o cliente na nuvem.");
        return;
    }
}

cliente.nome = nome;
cliente.telefone = telefone;
cliente.endereco = endereco;
cliente.tipo = tipo;
cliente.valor = valor;

localStorage.setItem("matiazzi-clientes", JSON.stringify(clientes));

fundo.remove();

mostrarClientes();
atualizarDesempenhoClientes();
mostrarManutencoesProximas();

alert("Cliente atualizado e salvo na nuvem com sucesso!");

        });
}


async function excluirCliente(indice) {

    if (!confirm("Deseja realmente excluir este cliente?")) {
        return;
    }

    const cliente = clientes[indice];

    if (cliente.id_supabase) {

        const { error } = await window.supabaseClient
            .from("clientes")
            .delete()
            .eq("id", cliente.id_supabase);

        if (error) {
            console.error("Erro ao excluir cliente no Supabase:", error);
            alert("Não foi possível excluir o cliente da nuvem.");
            return;
        }
    }

    clientes.splice(indice, 1);

    localStorage.setItem(
        "matiazzi-clientes",
        JSON.stringify(clientes)
    );

    mostrarClientes();
    atualizarDesempenhoClientes();
    carregarClientesAgendamento();
}



function mostrarManutencoesProximas() {
    const lista = document.getElementById("lista-manutencoes-proximas");

    const hoje = new Date();
    hoje.setHours(12, 0, 0, 0);

    const manutencoes = [];

    clientes.forEach(cliente => {

        if (cliente.tipo === "Avulso") return;

        // Primeiro, procura agendamentos futuros confirmados ou agendados.
        const proximoAgendamento = agendamentos
            .filter(a =>
                a.cliente === cliente.nome &&
                (a.status === "Confirmado" || a.status === "Agendado") &&
                a.data
            )
            .sort((a, b) => a.data.localeCompare(b.data))[0];

        if (proximoAgendamento) {
            const data = new Date(proximoAgendamento.data + "T12:00:00");

            const diferenca = Math.round(
                (data - hoje) / (1000 * 60 * 60 * 24)
            );

            if (diferenca <= 10) {
                manutencoes.push({
                    cliente: cliente.nome,
                    data: data,
                    diferenca: diferenca,
                    agendado: true
                });
            }

            return;
        }

        // Se não houver agendamento futuro, calcula pela última manutenção concluída.
        console.log("Cliente analisado:", cliente.nome, cliente.tipo);

console.log("Agendamentos encontrados:", agendamentos.filter(a =>
    a.cliente === cliente.nome
));
        const historico = agendamentos
            .filter(a =>
                a.cliente === cliente.nome &&
                a.status === "Concluído" &&
                a.data
            )
            .sort((a, b) => b.data.localeCompare(a.data));

        if (historico.length === 0) return;

        const proximaData = new Date(historico[0].data + "T12:00:00");

        if (cliente.tipo === "Semanal") {
            proximaData.setDate(proximaData.getDate() + 7);
        } else if (cliente.tipo === "Mensal") {
            proximaData.setMonth(proximaData.getMonth() + 1);
        } else if (cliente.tipo === "A cada 45 dias") {
            proximaData.setDate(proximaData.getDate() + 45);
        }

        const diferenca = Math.round(
            (proximaData - hoje) / (1000 * 60 * 60 * 24)
        );

        if (diferenca <= 10) {
            manutencoes.push({
                cliente: cliente.nome,
                data: proximaData,
                diferenca: diferenca,
                agendado: false
            });
        }
    });

    manutencoes.sort((a, b) => a.data - b.data);

    lista.innerHTML = "";

    if (manutencoes.length === 0) {
        lista.innerHTML = "<p>Nenhuma manutenção próxima.</p>";
        return;
    }

    manutencoes.forEach(item => {

        let mensagem;

        if (item.agendado) {
            mensagem = "Serviço já agendado";
        } else if (item.diferenca < 0) {
            mensagem = `Atrasada há ${Math.abs(item.diferenca)} dia(s)`;
        } else if (item.diferenca === 0) {
            mensagem = "Manutenção prevista para hoje";
        } else {
            mensagem = `Faltam ${item.diferenca} dia(s)`;
        }

        lista.innerHTML += `
            <div class="card" style="margin-top: 15px;">
                <h3>${item.cliente}</h3>
                <p>Próxima manutenção:
                ${item.data.toLocaleDateString("pt-BR")}</p>
                <p class="${item.diferenca < 0 ? 'manutencao-atrasada' : 'manutencao-em-dia'}">
    <strong>${mensagem}</strong>
</p>
<button onclick='avisarManutencaoWhatsApp(${JSON.stringify(item.cliente)}, ${item.diferenca})'>
    Avisar pelo WhatsApp
</button>
                ${!item.agendado ? `
                    <button onclick="agendarProximaManutencao('${item.cliente}')">
                        Agendar próxima manutenção
                    </button>
                ` : ""}
            </div>
        `;
    });
}

mostrarClientes();


function agendarProximaManutencao(nomeCliente) {
    const cliente = clientes.find(c => c.nome === nomeCliente);

    if (!cliente) {
        alert("Cliente não encontrado.");
        return;
    }

    const historico = agendamentos
        .filter(a =>
            a.cliente === cliente.nome &&
            (a.status === "Concluído" || a.status === "Confirmado") &&
            a.data
        )
        .sort((a, b) => b.data.localeCompare(a.data));

    if (historico.length === 0) {
        alert("Este cliente ainda não possui serviço concluído.");
        return;
    }

    const proximaData = new Date(historico[0].data + "T12:00:00");

    if (cliente.tipo === "Semanal") {
        proximaData.setDate(proximaData.getDate() + 7);
    } else if (cliente.tipo === "Mensal") {
        proximaData.setMonth(proximaData.getMonth() + 1);
    } else if (cliente.tipo === "A cada 45 dias") {
        proximaData.setDate(proximaData.getDate() + 45);
    }

    const ano = proximaData.getFullYear();
    const mes = String(proximaData.getMonth() + 1).padStart(2, "0");
    const dia = String(proximaData.getDate()).padStart(2, "0");

    document.getElementById("cliente-agendamento").value =
        clientes.indexOf(cliente);

    document.getElementById("data-agendamento").value =
        `${ano}-${mes}-${dia}`;

    document.getElementById("servico-agendamento").value = "Manutenção de jardim";

    document.getElementById("valor-agendamento").value = cliente.valor;

    alert("Data sugerida preenchida. Escolha o horário e confira os dados antes de salvar.");

    menuAgendamentos.click();
}

mostrarClientes();

// AVISAR CLIENTE PELO WHATSAPP

function avisarManutencaoWhatsApp(nomeCliente, diferenca) {

    const cliente = clientes.find(c => c.nome === nomeCliente);

    if (!cliente || !cliente.telefone) {
        alert("Este cliente não possui telefone cadastrado.");
        return;
    }

    let telefone = cliente.telefone.replace(/\D/g, "");

    if (!telefone.startsWith("55")) {
        telefone = "55" + telefone;
    }

    const emojiSorriso = String.fromCodePoint(0x1F60A);
const emojiFolha = String.fromCodePoint(0x1F33F);
console.log("Teste dos emojis:", emojiSorriso, emojiFolha);
console.log("Teste da codificação:", encodeURIComponent(emojiSorriso));

const mensagem = diferenca === 0
    ? `Olá, ${cliente.nome}! Tudo bem? ${emojiSorriso}

Passando para confirmar que sua manutenção de jardinagem está prevista para hoje! ${emojiFolha}

Nossa equipe está se organizando para realizar o serviço e deixar seu jardim bonito e bem cuidado.

Qualquer necessidade de ajuste, é só nos avisar!

Agradecemos pela preferência.
Matiazzi Paisagismo e Jardinagem.`
    : `Olá, ${cliente.nome}! Tudo bem? ${emojiSorriso}

Passando para avisar que sua manutenção de jardinagem está próxima do vencimento.

Gostaríamos de confirmar a próxima visita para manter seu jardim sempre bonito e bem cuidado. ${emojiFolha}

Se precisar ajustar a data, é só nos avisar!

Agradecemos pela preferência.
Matiazzi Paisagismo e Jardinagem.`;

const link = `https://api.whatsapp.com/send?phone=${telefone}&text=${encodeURIComponent(mensagem)}`;

console.log("Mensagem completa:", mensagem);
console.log("Link gerado:", link);

window.open(link, "_blank");
}

// NAVEGAÇÃO ENTRE TELAS

const menuClientes = document.getElementById("menu-clientes");
const menuVisaoGeral = document.getElementById("menu-visao-geral");
const menuMinhaConta = document.getElementById("menu-minha-conta");
const areaMinhaConta = document.getElementById("area-minha-conta");

const areaVisaoGeral = document.getElementById("area-visao-geral");
const areaClientes = document.getElementById("area-clientes");

menuClientes.addEventListener("click", function(event) {
    event.preventDefault();

    areaVisaoGeral.classList.add("tela-oculta");
    areaClientes.classList.remove("tela-oculta");
    areaHistorico.classList.add("tela-oculta");
    areaAgendamentos.classList.add("tela-oculta");
    areaFinanceiro.classList.add("tela-oculta");
    areaOrcamentos.classList.add("tela-oculta");
    areaCobrancas.classList.add("tela-oculta");
    areaMinhaConta.classList.add("tela-oculta");

    menuVisaoGeral.classList.remove("ativo");
    menuAgendamentos.classList.remove("ativo");
    menuFinanceiro.classList.remove("ativo");
    menuCobrancas.classList.remove("ativo");
    menuHistorico.classList.remove("ativo");
    menuOrcamentos.classList.remove("ativo");

    document.querySelectorAll(".sidebar nav a").forEach(item => {
    item.classList.remove("ativo");
});

menuClientes.classList.add("ativo");
});

menuVisaoGeral.addEventListener("click", function(event) {
    event.preventDefault();

    areaVisaoGeral.classList.remove("tela-oculta");
    areaVisaoGeral.querySelectorAll(".painel").forEach(tela => {
    tela.classList.remove("tela-oculta");
});
    areaFinanceiro.classList.add("tela-oculta");
    areaOrcamentos.classList.add("tela-oculta");
    document.getElementById("area-cobrancas").classList.add("tela-oculta");
    areaHistorico.classList.add("tela-oculta");
    areaClientes.classList.add("tela-oculta");
    areaAgendamentos.classList.add("tela-oculta");
    areaMinhaConta.classList.add("tela-oculta");

    menuClientes.classList.remove("ativo");
    menuAgendamentos.classList.remove("ativo");
    menuFinanceiro.classList.remove("ativo");
    menuCobrancas.classList.remove("ativo");
    menuHistorico.classList.remove("ativo");
    menuOrcamentos.classList.remove("ativo");
    document.querySelectorAll(".sidebar nav a").forEach(item => {
    item.classList.remove("ativo");
});

menuVisaoGeral.classList.add("ativo");
    menuMinhaConta.classList.remove("ativo");

    atualizarFinanceiro();
    mostrarManutencoesProximas();

});

// NAVEGAÇÃO MINHA CONTA

menuMinhaConta.addEventListener("click", function(event) {
    event.preventDefault();

    areaVisaoGeral.classList.add("tela-oculta");
    areaVisaoGeral.querySelectorAll(".painel").forEach(tela => {
    tela.classList.add("tela-oculta");
});
    areaClientes.classList.add("tela-oculta");
    areaHistorico.classList.add("tela-oculta");
    areaAgendamentos.classList.add("tela-oculta");
    areaFinanceiro.classList.add("tela-oculta");
    areaOrcamentos.classList.add("tela-oculta");
    areaCobrancas.classList.add("tela-oculta");

    areaMinhaConta.classList.remove("tela-oculta");

    menuVisaoGeral.classList.remove("ativo");
    menuClientes.classList.remove("ativo");
    menuAgendamentos.classList.remove("ativo");
    menuHistorico.classList.remove("ativo");
    menuOrcamentos.classList.remove("ativo");
    menuFinanceiro.classList.remove("ativo");
    menuCobrancas.classList.remove("ativo");

    menuMinhaConta.classList.add("ativo");
});


// NAVEGAÇÃO PARA AGENDAMENTOS

const menuAgendamentos = document.getElementById("menu-agendamentos");
const areaAgendamentos = document.getElementById("area-agendamentos");
const menuHistorico = document.getElementById("menu-historico");
const areaHistorico = document.getElementById("area-historico");

menuAgendamentos.addEventListener("click", function(event) {
    event.preventDefault();

    areaVisaoGeral.classList.add("tela-oculta");
areaClientes.classList.add("tela-oculta");
areaFinanceiro.classList.add("tela-oculta");
areaOrcamentos.classList.add("tela-oculta");
areaCobrancas.classList.add("tela-oculta");
areaAgendamentos.classList.remove("tela-oculta");
areaMinhaConta.classList.add("tela-oculta");
areaHistorico.classList.add("tela-oculta");

menuVisaoGeral.classList.remove("ativo");
menuClientes.classList.remove("ativo");
menuFinanceiro.classList.remove("ativo");
menuCobrancas.classList.remove("ativo");
menuOrcamentos.classList.remove("ativo");
menuHistorico.classList.remove("ativo");

document.querySelectorAll(".sidebar nav a").forEach(item => {
    item.classList.remove("ativo");
});

menuAgendamentos.classList.add("ativo");

    mostrarAgendamentos();
});

menuHistorico.addEventListener("click", function(event) {
    event.preventDefault();

    areaVisaoGeral.classList.add("tela-oculta");
    areaClientes.classList.add("tela-oculta");
    areaAgendamentos.classList.add("tela-oculta");
    areaFinanceiro.classList.add("tela-oculta");
    areaOrcamentos.classList.add("tela-oculta");
    areaCobrancas.classList.add("tela-oculta");
    areaMinhaConta.classList.add("tela-oculta");
    areaHistorico.classList.remove("tela-oculta");

    menuVisaoGeral.classList.remove("ativo");
    menuClientes.classList.remove("ativo");
    menuAgendamentos.classList.remove("ativo");
    menuFinanceiro.classList.remove("ativo");
    menuOrcamentos.classList.remove("ativo");
    menuCobrancas.classList.remove("ativo");

    document.querySelectorAll(".sidebar nav a").forEach(item => {
    item.classList.remove("ativo");
});

menuHistorico.classList.add("ativo");

    mostrarHistorico();
});


menuFinanceiro.addEventListener("click", function(event) {
    event.preventDefault();

    areaVisaoGeral.classList.add("tela-oculta");
    areaClientes.classList.add("tela-oculta");
    areaOrcamentos.classList.add("tela-oculta");
    areaAgendamentos.classList.add("tela-oculta");
    areaCobrancas.classList.add("tela-oculta");
    areaHistorico.classList.add("tela-oculta");
    areaMinhaConta.classList.add("tela-oculta");

    areaFinanceiro.classList.remove("tela-oculta");

    document.querySelectorAll(".sidebar nav a").forEach(item => {
        item.classList.remove("ativo");
    });

    menuFinanceiro.classList.add("ativo");

    atualizarFinanceiro();
});



menuCobrancas.addEventListener("click", function(event) {
    event.preventDefault();

    areaVisaoGeral.classList.add("tela-oculta");
    areaClientes.classList.add("tela-oculta");
    areaAgendamentos.classList.add("tela-oculta");
    areaMinhaConta.classList.add("tela-oculta");
    areaFinanceiro.classList.add("tela-oculta");
    areaOrcamentos.classList.add("tela-oculta");
    
    document.getElementById("area-cobrancas").classList.remove("tela-oculta");
    mostrarCobrancas();
    areaHistorico.classList.add("tela-oculta");

    menuVisaoGeral.classList.remove("ativo");
    menuClientes.classList.remove("ativo");
    menuAgendamentos.classList.remove("ativo");
    menuFinanceiro.classList.remove("ativo");
    menuOrcamentos.classList.remove("ativo");
    menuHistorico.classList.remove("ativo");

    document.querySelectorAll(".sidebar nav a").forEach(item => {
    item.classList.remove("ativo");
});

menuCobrancas.classList.add("ativo");
});

// NAVEGAÇÃO PARA ORÇAMENTOS

menuOrcamentos.addEventListener("click", function(event) {
    event.preventDefault();

    document.querySelectorAll(".sidebar nav a").forEach(item => {
        item.classList.remove("ativo");
    });

    document.querySelectorAll(".painel").forEach(tela => {
        tela.classList.add("tela-oculta");
    });

    areaOrcamentos.classList.remove("tela-oculta");
    menuOrcamentos.classList.add("ativo");

    carregarClientesOrcamento();
    mostrarOrcamentos();
});

// CARREGAR CLIENTES NO FORMULÁRIO DE AGENDAMENTO

function carregarClientesAgendamento() {
    const campoCliente = document.getElementById("cliente-agendamento");

    console.log("Clientes cadastrados:", clientes);
console.log("Campo encontrado:", campoCliente);

    campoCliente.innerHTML = '<option value="">Selecione um cliente</option>';

    clientes.forEach((cliente, indice) => {
        campoCliente.innerHTML += `
            <option value="${indice}">
                ${cliente.nome}
            </option>
        `;
    });
}

carregarClientesAgendamento();

// MOSTRAR AGENDAMENTOS


function mostrarAgendamentos() {
    const lista = document.getElementById("lista-agendamentos");

    lista.innerHTML = "<h3>Serviços agendados</h3>";

    const agora = new Date();

    [...agendamentos]
    .filter(agendamento => {
        const dataHora = new Date(
            `${agendamento.data}T${agendamento.horario}`
        );

        return dataHora >= agora;
    })
    .sort((a, b) => {
        const dataA = new Date(`${a.data}T${a.horario}`);
        const dataB = new Date(`${b.data}T${b.horario}`);

        return dataA - dataB;
    })
    .forEach(agendamento => {
        const indice = agendamentos.indexOf(agendamento);

        lista.innerHTML += `
            <div class="card" style="margin-top: 15px;">
                <h3>${agendamento.cliente}</h3>
                <p>Serviço: ${agendamento.servico}</p>
                <p>Endereço: ${agendamento.endereco || "Não informado"}</p>
                <p>Data: ${agendamento.data.split("-").reverse().join("/")}</p>
                <p>Horário: ${agendamento.horario}</p>
                <p>Valor: R$ ${Number(agendamento.valor).toFixed(2).replace(".", ",")}</p>

                <p>Pagamento: ${agendamento.pagamento || "Pendente"}</p>

                ${agendamento.pagamento !== "Recebido" ? `
                    <button class="botao-recebido" onclick="marcarPagamentoRecebido(${indice})">
                        Marcar como Recebido
                    </button>
                ` : `
                    <p style="color: green; font-weight: bold;">
                        Pagamento Recebido
                    </p>
                `}

                <p class="status-agendamento status-${agendamento.status.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-')}">
                    Status: ${agendamento.status}
                </p>

                <button onclick="editarAgendamento(${indice})">Editar</button>
                <button onclick="excluirAgendamento(${indice})">Excluir</button>
            </div>
        `;
    });
}

function mostrarProximosAgendamentos() {
    const lista = document.getElementById("lista-proximos-agendamentos");

    const agora = new Date();

    const proximos = [...agendamentos]
        .filter(agendamento => {
            const dataHora = new Date(
                `${agendamento.data}T${agendamento.horario}`
            );

            return dataHora >= agora &&
                agendamento.status !== "Cancelado" &&
                agendamento.status !== "Concluído";
        })
        .sort((a, b) => {
            const dataA = new Date(`${a.data}T${a.horario}`);
            const dataB = new Date(`${b.data}T${b.horario}`);

            return dataA - dataB;
        })
        .slice(0, 5);

    if (proximos.length === 0) {
        lista.innerHTML = "<p>Nenhum agendamento próximo.</p>";
        return;
    }

    lista.innerHTML = proximos.map(agendamento => `
        <div class="card" style="margin-top: 15px;">
            <h3>${agendamento.cliente}</h3>
            <p>Serviço: ${agendamento.servico}</p>
            <p>Data: ${agendamento.data.split("-").reverse().join("/")}</p>
            <p>Horário: ${agendamento.horario}</p>
            <p>Valor: R$ ${Number(agendamento.valor).toFixed(2).replace(".", ",")}</p>
            <p>Status: ${agendamento.status}</p>
        </div>
    `).join("");
}

function atualizarAtividadesDia() {
    const hoje = new Date();

    const dataHoje =
        hoje.getFullYear() + "-" +
        String(hoje.getMonth() + 1).padStart(2, "0") + "-" +
        String(hoje.getDate()).padStart(2, "0");

    const agendamentosHoje = agendamentos.filter(agendamento =>
        agendamento.data === dataHoje
    );

    const totalAgendados = agendamentosHoje.filter(
        agendamento => agendamento.status === "Agendado"
    ).length;

    const totalConfirmados = agendamentosHoje.filter(
        agendamento => agendamento.status === "Confirmado"
    ).length;

    const totalConcluidos = agendamentosHoje.filter(
        agendamento => agendamento.status === "Concluído"
    ).length;

    const totalCancelados = agendamentosHoje.filter(
        agendamento => agendamento.status === "Cancelado"
    ).length;

    document.getElementById("atividades-agendados").textContent = totalAgendados;
    document.getElementById("atividades-confirmados").textContent = totalConfirmados;
    document.getElementById("atividades-concluidos").textContent = totalConcluidos;
    document.getElementById("atividades-cancelados").textContent = totalCancelados;
}


function mostrarHistorico() {
    const lista = document.getElementById("lista-historico");

    const agora = new Date();

    const atendimentosAntigos = [...agendamentos]
        .filter(agendamento => {
            const dataHora = new Date(
                `${agendamento.data}T${agendamento.horario}`
            );

            return dataHora < agora;
        })
        .sort((a, b) => {
            const dataA = new Date(`${a.data}T${a.horario}`);
            const dataB = new Date(`${b.data}T${b.horario}`);

            return dataB - dataA;
        });

    lista.innerHTML = "<h3>Atendimentos anteriores</h3>";

    if (atendimentosAntigos.length === 0) {
        lista.innerHTML += "<p>Nenhum atendimento no histórico ainda.</p>";
        return;
    }

    atendimentosAntigos.forEach(agendamento => {
        const indice = agendamentos.indexOf(agendamento);
        const [ano, mes, dia] = agendamento.data.split("-");

        lista.innerHTML += `
            <div class="card" style="margin-top: 15px;">
                <h3>${agendamento.cliente}</h3>
                <p>Serviço: ${agendamento.servico}</p>
                <p>Data: ${dia}/${mes}/${ano}</p>
                <p>Horário: ${agendamento.horario}</p>
                <p>Valor: R$ ${Number(agendamento.valor).toFixed(2).replace(".", ",")}</p>
                <p>Pagamento: ${agendamento.pagamento || "Pendente"}</p>
                <p>Status: ${agendamento.status}</p>

                <button onclick="excluirDoHistorico(${indice})"
                    style="background: #c0392b; color: white; border: none; padding: 10px 16px; border-radius: 8px; cursor: pointer; margin-top: 10px;">
                    Excluir do histórico
                </button>
            </div>
        `;
    });
}


async function excluirDoHistorico(indice) {
    const confirmar = confirm(
        "Deseja realmente excluir este atendimento? Essa ação não poderá ser desfeita."
    );

    if (!confirmar) return;

    const agendamento = agendamentos[indice];

    if (!agendamento) return;

    if (agendamento.id_supabase) {
        const { error } = await window.supabaseClient
            .from("agendamentos")
            .delete()
            .eq("id", agendamento.id_supabase);

        if (error) {
            console.error("Erro ao excluir atendimento na nuvem:", error);
            alert("Não foi possível excluir o atendimento na nuvem.");
            return;
        }
    }

    agendamentos.splice(indice, 1);

    localStorage.setItem(
        "matiazzi-agendamentos",
        JSON.stringify(agendamentos)
    );

    mostrarHistorico();
    mostrarAgendamentos();
    mostrarProximosAgendamentos();
    atualizarAtividadesDia();
    mostrarManutencoesProximas();
    atualizarFinanceiro();
    atualizarRankingClientes();

    alert("Atendimento excluído com sucesso!");
}



// SALVAR AGENDAMENTO

const formAgendamento = document.getElementById("form-agendamento");

formAgendamento.addEventListener("submit", async function(event) {
    event.preventDefault();

    const indiceCliente = document.getElementById("cliente-agendamento").value;
    const cliente = clientes[indiceCliente];

    if (!cliente) {
        alert("Selecione um cliente.");
        return;
    }

    const agendamento = {
        cliente: cliente.nome,
        endereco: cliente.endereco,
        servico: document.getElementById("servico-agendamento").value.trim(),
        data: document.getElementById("data-agendamento").value,
        horario: document.getElementById("horario-agendamento").value,
        valor: Number(document.getElementById("valor-agendamento").value),
        status: document.getElementById("status-agendamento").value,

pagamento: document.getElementById("pagamento-agendamento").value,

formaPagamento: document.getElementById("forma-pagamento-agendamento").value
    };

const { data: sessaoData, error: erroSessao } =
    await window.supabaseClient.auth.getSession();

if (erroSessao || !sessaoData.session) {
    alert("Sua sessão expirou. Faça login novamente.");
    return;
}

const { data, error } = await window.supabaseClient
    .from("agendamentos")
    .insert({
        usuario_id: sessaoData.session.user.id,
        cliente_id: cliente.id_supabase || null,
        cliente_nome: cliente.nome,
        servico: agendamento.servico,
        data: agendamento.data,
        horario: agendamento.horario,
        valor: agendamento.valor,
        status: agendamento.status,
        pagamento: agendamento.pagamento,
        forma_pagamento: agendamento.formaPagamento
    })
    .select()
    .single();

if (error) {
    console.error("Erro ao salvar agendamento no Supabase:", error);
    alert("Não foi possível salvar o agendamento na nuvem.");
    return;
}

agendamento.id_supabase = data.id;

    agendamentos.push(agendamento);


localStorage.setItem("matiazzi-agendamentos", JSON.stringify(agendamentos));

formAgendamento.reset();
const hoje = new Date();
const dataHoje = hoje.getFullYear() + "-" +
    String(hoje.getMonth() + 1).padStart(2, "0") + "-" +
    String(hoje.getDate()).padStart(2, "0");

const totalAgendamentosHoje = agendamentos.filter(agendamento =>
    agendamento.data === dataHoje &&
    agendamento.status !== "Cancelado"
).length;

document.getElementById("agendamentos-hoje").textContent =
    totalAgendamentosHoje;
const ano = hoje.getFullYear();
const mes = String(hoje.getMonth() + 1).padStart(2, "0");
const dia = String(hoje.getDate()).padStart(2, "0");

document.getElementById("data-agendamento").value =
    `${ano}-${mes}-${dia}`;

mostrarAgendamentos();

mostrarProximosAgendamentos();

atualizarAtividadesDia();

mostrarManutencoesProximas();

atualizarFinanceiro();

atualizarRankingClientes();

    alert("Agendamento salvo com sucesso!");
});

// EXCLUIR AGENDAMENTO

async function excluirAgendamento(indice) {
    if (confirm("Deseja realmente excluir este agendamento?")) {
                const agendamento = agendamentos[indice];

        if (!agendamento) {
            return;
        }

        if (agendamento.id_supabase) {
            const { error } = await window.supabaseClient
                .from("agendamentos")
                .delete()
                .eq("id", agendamento.id_supabase);

            if (error) {
                console.error("Erro ao excluir agendamento no Supabase:", error);
                alert("Não foi possível excluir o agendamento da nuvem.");
                return;
            }
        }
        agendamentos.splice(indice, 1);

        localStorage.setItem(
            "matiazzi-agendamentos",
            JSON.stringify(agendamentos)
        );

        mostrarAgendamentos();
        mostrarProximosAgendamentos();
        atualizarAtividadesDia();
        mostrarManutencoesProximas();

        atualizarFinanceiro();
        atualizarRankingClientes();
    }
}

// EDITAR AGENDAMENTO


function editarAgendamento(indice) {
    const agendamento = agendamentos[indice];

    if (!agendamento) return;

    document.getElementById("editor-agendamento")?.remove();

    const escapar = valor => String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    const statusOpcoes = ["Agendado", "Confirmado", "Concluído", "Cancelado"];
    const servicosOpcoes = [
    "Manutenção de jardins",
    "Poda de plantas",
    "Corte de grama",
    "Limpeza de terreno",
    "Outro serviço"
];

if (!servicosOpcoes.includes(agendamento.servico)) {
    servicosOpcoes.unshift(agendamento.servico);
}
    const pagamentoOpcoes = ["Pendente", "Recebido"];

    const editor = document.createElement("div");
    editor.id = "editor-agendamento";

    editor.innerHTML = `
        <div style="
            position: fixed;
            inset: 0;
            background: rgba(0,0,0,0.65);
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            z-index: 9999;
        ">
            <div style="
                background: white;
                padding: 25px;
                border-radius: 14px;
                width: 100%;
                max-width: 500px;
                max-height: 90vh;
                overflow-y: auto;
            ">
                <h2>Editar Agendamento</h2>
                <p>Cliente: <strong>${escapar(agendamento.cliente)}</strong></p>

                <form id="form-editar-agendamento">

                    <label>Serviço</label>
<select name="servico" required
    style="width:100%; padding:10px; margin:8px 0 15px;">
    ${servicosOpcoes.map(opcao =>
        `<option value="${escapar(opcao)}" ${agendamento.servico === opcao ? "selected" : ""}>${escapar(opcao)}</option>`
    ).join("")}
</select>

                    <label>Data</label>
                    <input name="data" type="date"
                        value="${escapar(agendamento.data)}" required
                        style="width:100%; padding:10px; margin:8px 0 15px;">

                    <label>Horário</label>
                    <input name="horario" type="time"
                        value="${escapar(agendamento.horario)}" required
                        style="width:100%; padding:10px; margin:8px 0 15px;">

                    <label>Valor (R$)</label>
                    <input name="valor" type="number" min="0" step="0.01"
                        value="${escapar(agendamento.valor)}" required
                        style="width:100%; padding:10px; margin:8px 0 15px;">

                    <label>Status do serviço</label>
                    <select name="status"
                        style="width:100%; padding:10px; margin:8px 0 15px;">
                        ${statusOpcoes.map(opcao =>
                            `<option value="${opcao}" ${agendamento.status === opcao ? "selected" : ""}>${opcao}</option>`
                        ).join("")}
                    </select>

                    <label>Status do pagamento</label>
                    <select name="pagamento"
                        style="width:100%; padding:10px; margin:8px 0 20px;">
                        ${pagamentoOpcoes.map(opcao =>
                            `<option value="${opcao}" ${(agendamento.pagamento || "Pendente") === opcao ? "selected" : ""}>${opcao}</option>`
                        ).join("")}
                    </select>

                    <button type="submit"
                        style="background:#176b45; color:white; padding:12px 20px; border:0; border-radius:7px; cursor:pointer;">
                        Salvar alterações
                    </button>

                    <button type="button" id="cancelar-edicao"
                        style="background:#ddd; padding:12px 20px; border:0; border-radius:7px; cursor:pointer;">
                        Cancelar
                    </button>

                </form>
            </div>
        </div>
    `;

    document.body.appendChild(editor);

    document.getElementById("cancelar-edicao").addEventListener("click", function() {
        editor.remove();
    });

    document.getElementById("form-editar-agendamento")
        .addEventListener("submit", async function(event) {
            event.preventDefault();

            const formulario = event.target;

            const novoValor = Number(formulario.elements.valor.value);

            if (!Number.isFinite(novoValor) || novoValor < 0) {
                alert("Informe um valor válido.");
                return;
            }

            agendamento.servico = formulario.elements.servico.value.trim();
            agendamento.data = formulario.elements.data.value;
            agendamento.horario = formulario.elements.horario.value;
            agendamento.valor = novoValor;
            agendamento.status = formulario.elements.status.value;
            agendamento.pagamento = formulario.elements.pagamento.value;

if (agendamento.pagamento === "Recebido") {

    if (!agendamento.dataRecebimento) {
        const hoje = new Date();

        agendamento.dataRecebimento =
            hoje.getFullYear() + "-" +
            String(hoje.getMonth() + 1).padStart(2, "0") + "-" +
            String(hoje.getDate()).padStart(2, "0");
    }

} else {
    agendamento.dataRecebimento = null;
}
            if (agendamento.id_supabase) {
    const { error } = await window.supabaseClient
        .from("agendamentos")
        .update({
    servico: agendamento.servico,
    data: agendamento.data,
    horario: agendamento.horario,
    valor: agendamento.valor,
    status: agendamento.status,
    pagamento: agendamento.pagamento,
    data_pagamento: agendamento.dataRecebimento
})
        .eq("id", agendamento.id_supabase);

    if (error) {
        console.error("Erro ao atualizar agendamento no Supabase:", error);
        alert("Erro ao atualizar na nuvem. As alterações não foram salvas.");
        return;
    }
}

            localStorage.setItem(
                "matiazzi-agendamentos",
                JSON.stringify(agendamentos)
            );

            editor.remove();

            mostrarAgendamentos();
            mostrarProximosAgendamentos();
            atualizarAtividadesDia();
            mostrarHistorico();
            mostrarManutencoesProximas();
            atualizarFinanceiro();
            atualizarRankingClientes();

            alert("Agendamento atualizado com sucesso!");
        });
}


// FILTRAR AGENDAMENTOS POR DATA

function mostrarAgendaDiaria() {
    const dataSelecionada = document.getElementById("data-filtro-agenda").value;
    const lista = document.getElementById("lista-agenda-diaria");

    lista.innerHTML = "";

    if (!dataSelecionada) {
        lista.innerHTML = "<p>Selecione uma data para visualizar os atendimentos.</p>";
        return;
    }

    const atendimentosDoDia = agendamentos
        .filter(agendamento => agendamento.data === dataSelecionada)
        .sort((a, b) => a.horario.localeCompare(b.horario));

    if (atendimentosDoDia.length === 0) {
        lista.innerHTML = "<p>Nenhum atendimento agendado para esta data.</p>";
        return;
    }

    atendimentosDoDia.forEach(agendamento => {
        lista.innerHTML += `
            <div class="card" style="margin-top: 15px;">
                <h3>${agendamento.horario} - ${agendamento.cliente}</h3>
                <p>Serviço: ${agendamento.servico}</p>
                <p>Endereço: ${agendamento.endereco || "Não informado"}</p>
                <p>Status: ${agendamento.status}</p>
            </div>
        `;
    });
}

document.getElementById("data-filtro-agenda")
    .addEventListener("change", mostrarAgendaDiaria);

    // AGENDA SEMANAL E MENSAL

function mostrarAgendaPeriodo() {

    const tipo = document.getElementById("tipo-visualizacao").value;
    const dataSelecionada = document.getElementById("data-periodo").value;
    const lista = document.getElementById("lista-agenda-periodo");

    lista.innerHTML = "";

    if (!dataSelecionada) {
        lista.innerHTML = "<p>Escolha uma data para visualizar os atendimentos.</p>";
        return;
    }

    let inicio;
    let fim;
    let titulo;

    if (tipo === "semana") {

        const partes = dataSelecionada.split("-");
        const dataBase = new Date(
            Number(partes[0]),
            Number(partes[1]) - 1,
            Number(partes[2])
        );

        const diaSemana = dataBase.getDay();
        const deslocamento = diaSemana === 0 ? -6 : 1 - diaSemana;

        const inicioSemana = new Date(dataBase);
        inicioSemana.setDate(dataBase.getDate() + deslocamento);

        const fimSemana = new Date(inicioSemana);
        fimSemana.setDate(inicioSemana.getDate() + 6);

        function formatarDataISO(data) {
            const ano = data.getFullYear();
            const mes = String(data.getMonth() + 1).padStart(2, "0");
            const dia = String(data.getDate()).padStart(2, "0");

            return `${ano}-${mes}-${dia}`;
        }

        inicio = formatarDataISO(inicioSemana);
        fim = formatarDataISO(fimSemana);

        titulo = "Atendimentos da semana";

    } else {

        inicio = dataSelecionada.slice(0, 7) + "-01";
        fim = dataSelecionada.slice(0, 7) + "-31";

        titulo = "Atendimentos do mês";
    }

    const atendimentos = agendamentos
        .filter(agendamento =>
            agendamento.data >= inicio &&
            agendamento.data <= fim
        )
        .sort((a, b) => {
            return a.data.localeCompare(b.data) ||
                   a.horario.localeCompare(b.horario);
        });

    lista.innerHTML = `<h4>${titulo}</h4>`;

    if (atendimentos.length === 0) {
        lista.innerHTML += "<p>Nenhum atendimento encontrado neste período.</p>";
        return;
    }

    atendimentos.forEach(agendamento => {

        const partesData = agendamento.data.split("-");
        const dataFormatada =
            `${partesData[2]}/${partesData[1]}/${partesData[0]}`;

        lista.innerHTML += `
            <div class="card" style="margin-top: 15px;">

                <h3>${dataFormatada} - ${agendamento.horario}</h3>

                <p><strong>Cliente:</strong> ${agendamento.cliente}</p>

                <p><strong>Serviço:</strong> ${agendamento.servico}</p>

                <p><strong>Endereço:</strong> ${agendamento.endereco || "Não informado"}</p>

                <p>
    <strong>Status:</strong>
    <span class="status-calendario status-${agendamento.status.toLowerCase()}">
        ${agendamento.status}
    </span>
</p>

            </div>
        `;
    });
}

document.getElementById("tipo-visualizacao")
    .addEventListener("change", mostrarAgendaPeriodo);

document.getElementById("data-periodo")
    .addEventListener("change", mostrarAgendaPeriodo);

    // CALENDÁRIO VISUAL MENSAL

let mesCalendario = new Date();

function mostrarCalendarioMensal() {

    const calendario = document.getElementById("calendario-mensal");
    const tituloMes = document.getElementById("mes-atual");

    calendario.innerHTML = "";

    const ano = mesCalendario.getFullYear();
    const mes = mesCalendario.getMonth();

    const nomeMes = mesCalendario.toLocaleDateString("pt-BR", {
        month: "long",
        year: "numeric"
    });

    tituloMes.textContent =
        nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1);

    const primeiroDia = new Date(ano, mes, 1);
    const ultimoDia = new Date(ano, mes + 1, 0);

    const diasSemana = [
        "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"
    ];

    diasSemana.forEach(dia => {
        calendario.innerHTML += `
            <div class="dia-semana">${dia}</div>
        `;
    });

    let deslocamento = primeiroDia.getDay();
    deslocamento = deslocamento === 0 ? 6 : deslocamento - 1;

    for (let i = 0; i < deslocamento; i++) {
        calendario.innerHTML += `<div></div>`;
    }

    for (let dia = 1; dia <= ultimoDia.getDate(); dia++) {

        const dataCompleta =
            `${ano}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;

        const atendimentos = agendamentos.filter(
            agendamento => agendamento.data === dataCompleta
        );
const hoje = new Date();

const ehHoje =
    dia === hoje.getDate() &&
    mes === hoje.getMonth() &&
    ano === hoje.getFullYear();
    let classe = "dia-calendario";

if (atendimentos.length > 0) {
    classe += " tem-agendamento";
}

if (ehHoje) {
    classe += " dia-hoje";
}
        

        calendario.innerHTML += `
    <div class="${classe}" data-data="${dataCompleta}" onclick="mostrarAtendimentosCalendario('${dataCompleta}')">
        <strong>${dia}</strong>
        ${
            atendimentos.length > 0
                ? `<small>${atendimentos.length} atendimento(s)</small>`
                : ""
        }
    </div>
`;
    }
}

// BOTÃO MÊS ANTERIOR

document.getElementById("mes-anterior")
    .addEventListener("click", function() {

        mesCalendario.setMonth(mesCalendario.getMonth() - 1);

        mostrarCalendarioMensal();
    });

// BOTÃO PRÓXIMO MÊS

document.getElementById("proximo-mes")
    .addEventListener("click", function() {

        mesCalendario.setMonth(mesCalendario.getMonth() + 1);

        mostrarCalendarioMensal();
    });

mostrarCalendarioMensal();

// MOSTRAR ATENDIMENTOS DO DIA SELECIONADO NO CALENDÁRIO

function mostrarAtendimentosCalendario(dataSelecionada) {

    const area = document.getElementById("atendimentos-calendario");

    area.innerHTML = "";

    document.querySelectorAll("#calendario-mensal .dia-calendario").forEach(dia => {
    dia.classList.remove("dia-selecionado");

    if (dia.dataset.data === dataSelecionada) {
        dia.classList.add("dia-selecionado");
    }
});

    const partesData = dataSelecionada.split("-");

    const dataFormatada =
        `${partesData[2]}/${partesData[1]}/${partesData[0]}`;

    const atendimentosDoDia = agendamentos
        .filter(agendamento => agendamento.data === dataSelecionada)
        .sort((a, b) => a.horario.localeCompare(b.horario));

    area.innerHTML = `
    <h3>Agenda do dia</h3>
    <p style="color: #64748b; margin-top: -8px; margin-bottom: 20px;">
        ${dataFormatada} — ${atendimentosDoDia.length} atendimento(s)
    </p>
`;

    if (atendimentosDoDia.length === 0) {

        area.innerHTML += `
            <p>Nenhum atendimento agendado para este dia.</p>
        `;

        return;
    }

    atendimentosDoDia.forEach(agendamento => {

        area.innerHTML += `
            <div class="card">

                <h3 class="titulo-atendimento">
    <span class="horario-atendimento">${agendamento.horario}</span>
    ${agendamento.cliente}
</h3>

                <p><strong>Serviço:</strong> ${agendamento.servico}</p>

                <p><strong>Endereço:</strong> ${agendamento.endereco || "Não informado"}</p>

                <p><strong>Valor:</strong> R$ ${Number(agendamento.valor).toFixed(2).replace(".", ",")}</p>

                <p><strong>Status:</strong> ${agendamento.status}</p>

            </div>
        `;
    });
}

// CÁLCULOS DO PAINEL FINANCEIRO

function atualizarRankingClientes() {
    const lista = document.getElementById("lista-ranking-clientes");

    const faturamentoPorCliente = new Map();

    agendamentos
        .filter(agendamento =>
            agendamento.status === "Concluído" &&
            agendamento.pagamento === "Recebido"
        )
        .forEach(agendamento => {
            const nome = agendamento.cliente;
            const valor = Number(agendamento.valor) || 0;

            faturamentoPorCliente.set(
                nome,
                (faturamentoPorCliente.get(nome) || 0) + valor
            );
        });

    const ranking = [...faturamentoPorCliente.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    if (ranking.length === 0) {
        lista.innerHTML = "<p>Nenhum atendimento recebido registrado.</p>";
        return;
    }

    lista.innerHTML = ranking.map((item, indice) => `
        <div class="card" style="margin-top: 15px;">
            <h3>${indice + 1}º lugar — ${item[0]}</h3>
            <p>Total recebido: ${item[1].toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL"
            })}</p>
        </div>
    `).join("");
}

function atualizarFinanceiro() {

    const seletorMes = document.getElementById("mes-financeiro");

    const hoje = new Date();

    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");

    if (!seletorMes.value) {
        seletorMes.value = `${ano}-${mes}`;
    }

    const mesSelecionado = seletorMes.value;
    // Agendamentos previstos para o mês selecionado.
const agendamentosDoMes = agendamentos.filter(agendamento =>
    agendamento.data &&
    agendamento.data.startsWith(mesSelecionado) &&
    agendamento.status !== "Cancelado"
);

    // Considera todos os agendamentos do mês, exceto cancelados.

    const faturamentoDoMes = agendamentos
    .filter(agendamento =>
        agendamento.status !== "Cancelado" &&
        agendamento.pagamento === "Recebido" &&
        agendamento.dataRecebimento &&
        agendamento.dataRecebimento.startsWith(mesSelecionado)
    )
    .reduce(
        (total, agendamento) => total + Number(agendamento.valor || 0),
        0
    );

    document.getElementById("servicos-mensais").textContent =
        agendamentosDoMes.length;


    // Faturamento: pagamentos recebidos no mês selecionado.
const faturamento = agendamentos
    .filter(agendamento =>
        agendamento.status !== "Cancelado" &&
        agendamento.pagamento === "Recebido" &&
        agendamento.dataRecebimento &&
        agendamento.dataRecebimento.startsWith(mesSelecionado)
    )
    .reduce(
        (total, agendamento) => total + Number(agendamento.valor || 0),
        0
    );

// Total efetivamente recebido no mês.
const recebidos = faturamento;
// Cálculos da Visão Geral: sempre considerar o mês atual.

const mesAtual =
    hoje.getFullYear() + "-" +
    String(hoje.getMonth() + 1).padStart(2, "0");

const faturamentoGeral = agendamentos
    .filter(agendamento =>
        agendamento.status !== "Cancelado" &&
        agendamento.pagamento === "Recebido" &&
        agendamento.dataRecebimento &&
        agendamento.dataRecebimento.startsWith(mesAtual)
    )
    .reduce(
        (total, agendamento) => total + Number(agendamento.valor || 0),
        0
    );

const pendentesGeral = agendamentos
    .filter(agendamento =>
        agendamento.status !== "Cancelado" &&
        agendamento.data &&
        agendamento.data.startsWith(mesAtual) &&
        agendamento.pagamento !== "Recebido"
    )
    .reduce(
        (total, agendamento) => total + Number(agendamento.valor || 0),
        0
    );

// Pendentes: serviços agendados para o mês que ainda não foram pagos.
const pendentes = agendamentosDoMes
    .filter(agendamento => agendamento.pagamento !== "Recebido")
    .reduce(
        (total, agendamento) => total + Number(agendamento.valor || 0),
        0
    );

    const formatarMoeda = valor => valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

    document.getElementById("faturamento-mensal").textContent =
        formatarMoeda(faturamento);

    document.getElementById("valores-recebidos").textContent =
        formatarMoeda(recebidos);

    document.getElementById("valores-pendentes").textContent =
        formatarMoeda(pendentes);

    document.getElementById("valores-a-receber").textContent =
        formatarMoeda(pendentes);

    document.getElementById("faturamento-geral").textContent =
    formatarMoeda(faturamentoGeral);

document.getElementById("recebidos-geral").textContent =
    formatarMoeda(faturamentoGeral);

document.getElementById("pendentes-geral").textContent =
    formatarMoeda(pendentesGeral);

        mostrarGraficoFinanceiro();
        mostrarDespesas();
atualizarResumoDespesas();
}


function mostrarGraficoFinanceiro() {

    const grafico = document.getElementById("grafico-ultimos-meses");

    const hoje = new Date();
    const meses = [];

    for (let i = 5; i >= 0; i--) {
        const data = new Date(
            hoje.getFullYear(),
            hoje.getMonth() - i,
            1
        );

        const ano = data.getFullYear();
        const mes = String(data.getMonth() + 1).padStart(2, "0");

        const chave = `${ano}-${mes}`;

        const total = agendamentos
            .filter(a =>
                a.data &&
                a.data.startsWith(chave) &&
                a.status === "Concluído"
            )
            .reduce((soma, a) => soma + Number(a.valor || 0), 0);

        meses.push({
            nome: data.toLocaleDateString("pt-BR", {
                month: "short"
            }),
            total: total
        });
    }

    const maiorValor = Math.max(...meses.map(m => m.total), 1);

    grafico.innerHTML = "";

    meses.forEach(mes => {

        const altura = Math.max(
            (mes.total / maiorValor) * 160,
            4
        );

        grafico.innerHTML += `
            <div class="barra-mes">
                <span class="valor">
                    ${mes.total.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                        maximumFractionDigits: 0
                    })}
                </span>

                <div class="barra" style="height: ${altura}px;"></div>

                <span class="nome-mes">${mes.nome}</span>
            </div>
        `;
    });
}


function gerarRelatorioFinanceiro() {

    const mesSelecionado = document.getElementById("mes-financeiro").value;

    if (!mesSelecionado) {
        alert("Selecione um mês para gerar o relatório.");
        return;
    }

    const [ano, mes] = mesSelecionado.split("-");

    const nomeMes = new Date(
        Number(ano),
        Number(mes) - 1,
        1
    ).toLocaleDateString("pt-BR", {
        month: "long",
        year: "numeric"
    });

    // SERVIÇOS CONCLUÍDOS NO MÊS
const servicos = agendamentos.filter(a =>
    a.data &&
    a.data.startsWith(mesSelecionado) &&
    a.status === "Concluído"
);

// FATURAMENTO DOS SERVIÇOS CONCLUÍDOS
const faturamento = servicos.reduce(
    (total, a) => total + Number(a.valor || 0),
    0
);

// DINHEIRO RECEBIDO NO MÊS
const recebidos = agendamentos
    .filter(a =>
        a.status !== "Cancelado" &&
        a.pagamento === "Recebido" &&
        a.dataRecebimento &&
        a.dataRecebimento.startsWith(mesSelecionado)
    )
    .reduce(
        (total, a) => total + Number(a.valor || 0),
        0
    );

// SERVIÇOS CONCLUÍDOS QUE AINDA NÃO FORAM PAGOS
const pendentes = servicos
    .filter(a => a.pagamento !== "Recebido")
    .reduce(
        (total, a) => total + Number(a.valor || 0),
        0
    );

    const moeda = valor => Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

    const escapar = texto => String(texto ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caractere]);

    const linhas = servicos.map(a => {
        const [anoData, mesData, diaData] = a.data.split("-");

        return `
            <tr>
                <td>${escapar(a.cliente)}</td>
                <td>${escapar(a.servico)}</td>
                <td>${diaData}/${mesData}/${anoData}</td>
                <td>${moeda(a.valor)}</td>
                <td>${escapar(a.pagamento || "Pendente")}</td>
            </tr>
        `;
    }).join("");

    const janela = window.open("", "_blank");

    if (!janela) {
        alert("O navegador bloqueou a abertura do relatório. Permita pop-ups para este site.");
        return;
    }

    janela.document.write(`
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
            <meta charset="UTF-8">
            <title>Relatório Financeiro - Matiazzi</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    padding: 35px;
                    color: #26382c;
                }

                h1 {
                    color: #214b31;
                    margin-bottom: 5px;
                }

                .resumo {
                    display: flex;
                    gap: 15px;
                    margin: 30px 0;
                }

                .indicador {
                    flex: 1;
                    padding: 15px;
                    border: 1px solid #dce5dd;
                    border-radius: 8px;
                }

                .indicador strong {
                    display: block;
                    margin-top: 10px;
                    font-size: 19px;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-top: 25px;
                }

                th, td {
                    padding: 12px;
                    border: 1px solid #ddd;
                    text-align: left;
                }

                th {
                    background: #214b31;
                    color: white;
                }

                @media print {
                    body { padding: 10px; }
                }
            </style>
        </head>
        <body>
            <h1>MATIAZZI</h1>
            <h2>Relatório Financeiro</h2>
            <p>Período: ${escapar(nomeMes)}</p>
            <p>Serviços concluídos: ${servicos.length}</p>

            <div class="resumo">
                <div class="indicador">
                    Faturamento
                    <strong>${moeda(faturamento)}</strong>
                </div>

                <div class="indicador">
                    Recebidos
                    <strong>${moeda(recebidos)}</strong>
                </div>

                <div class="indicador">
                    Pendentes
                    <strong>${moeda(pendentes)}</strong>
                </div>
            </div>

            <h3>Detalhamento dos serviços</h3>

            <table>
                <thead>
                    <tr>
                        <th>Cliente</th>
                        <th>Serviço</th>
                        <th>Data</th>
                        <th>Valor</th>
                        <th>Pagamento</th>
                    </tr>
                </thead>
                <tbody>
                    ${linhas || '<tr><td colspan="5">Nenhum serviço concluído neste mês.</td></tr>'}
                </tbody>
            </table>
        </body>
        </html>
    `);

    janela.document.close();

    janela.onload = function() {
        janela.print();
    };
}

function mostrarDespesas() {
    const lista = document.getElementById("lista-despesas");
    const mesSelecionado = document.getElementById("mes-financeiro").value;

    const despesasFiltradas = despesas
        .map((despesa, indice) => ({ despesa, indice }))
        .filter(item => item.despesa.data.startsWith(mesSelecionado))
        .sort((a, b) => b.despesa.data.localeCompare(a.despesa.data));

    if (despesasFiltradas.length === 0) {
        lista.innerHTML = "<p>Nenhuma despesa cadastrada neste mês.</p>";
        return;
    }

    lista.innerHTML = despesasFiltradas.map(item => `
        <div class="card">
            <h4>${item.despesa.categoria}</h4>
            <p>Data: ${item.despesa.data.split("-").reverse().join("/")}</p>
            <p>Valor: R$ ${Number(item.despesa.valor).toFixed(2).replace(".", ",")}</p>

            <button onclick="editarDespesa(${item.indice})">
    ✏️ Editar
</button>

<button class="btn-excluir-despesa" onclick="excluirDespesa(${item.indice})">
    <span>🗑</span> Excluir
</button>
        </div>
    `).join("");
}

// EXCLUIR DESPESA

async function excluirDespesa(indice) {

    const despesa = despesas[indice];

    if (!despesa) return;

    const confirmar = confirm(
        "Deseja realmente excluir esta despesa?"
    );

    if (!confirmar) return;

    const { error } = await window.supabaseClient
        .from("despesas")
        .delete()
        .eq("id", despesa.id_supabase);

    if (error) {
        console.error("Erro ao excluir despesa:", error);
        alert("Não foi possível excluir a despesa.");
        return;
    }

    despesas.splice(indice, 1);

    localStorage.setItem(
        "matiazzi-despesas",
        JSON.stringify(despesas)
    );

    mostrarDespesas();
    atualizarResumoDespesas();

    atualizarFinanceiro();

    alert("Despesa excluída com sucesso!");
}

function editarDespesa(indice) {

    const despesa = despesas[indice];

    if (!despesa) return;

    window.indiceDespesaEmEdicao = indice;

    document.getElementById("editar-categoria-despesa").value =
        despesa.categoria;

    document.getElementById("editar-valor-despesa").value =
        despesa.valor;

    document.getElementById("modal-editar-despesa").style.display =
        "flex";
}

function fecharModalDespesa() {

    document.getElementById("modal-editar-despesa").style.display =
        "none";

    window.indiceDespesaEmEdicao = null;
}


async function salvarEdicaoDespesa() {

    const indice = window.indiceDespesaEmEdicao;
    const despesa = despesas[indice];

    if (!despesa) return;

    const categoria = document
        .getElementById("editar-categoria-despesa")
        .value.trim();

    const valor = Number(
        document.getElementById("editar-valor-despesa").value
    );

    if (!categoria || !Number.isFinite(valor) || valor <= 0) {
        alert("Preencha os campos corretamente.");
        return;
    }

    const { error } = await window.supabaseClient
        .from("despesas")
        .update({
            categoria: categoria,
            valor: valor
        })
        .eq("id", despesa.id_supabase);

    if (error) {
        console.error("Erro ao editar despesa:", error);
        alert("Não foi possível atualizar a despesa.");
        return;
    }

    despesa.categoria = categoria;
    despesa.valor = valor;

    localStorage.setItem(
        "matiazzi-despesas",
        JSON.stringify(despesas)
    );

    fecharModalDespesa();

    mostrarDespesas();
    atualizarResumoDespesas();

    alert("Despesa atualizada com sucesso!");
}

function atualizarResumoDespesas() {
    const mesSelecionado = document.getElementById("mes-financeiro").value;

    const despesasDoMes = despesas.filter(despesa =>
        despesa.data.startsWith(mesSelecionado)
    );

    const totalDespesas = despesasDoMes.reduce(
        (total, despesa) => total + Number(despesa.valor),
        0
    );

    const faturamentoDoMes = agendamentos
    .filter(agendamento =>
        agendamento.status !== "Cancelado" &&
        agendamento.pagamento === "Recebido" &&
        agendamento.dataRecebimento &&
        agendamento.dataRecebimento.startsWith(mesSelecionado)
    )
    .reduce(
        (total, agendamento) => total + Number(agendamento.valor || 0),
        0
    );

    const lucroLiquido = faturamentoDoMes - totalDespesas;

    document.getElementById("total-despesas").textContent =
        totalDespesas.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });

    document.getElementById("lucro-liquido").textContent =
        lucroLiquido.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });

        document.getElementById("lucro-geral").textContent =
    lucroLiquido.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

document.getElementById("mes-financeiro")
    .addEventListener("change", atualizarFinanceiro);

atualizarFinanceiro();
atualizarTotalOrcamentosPendentes();
atualizarDesempenhoClientes();
atualizarRankingClientes();
mostrarManutencoesProximas();
mostrarProximosAgendamentos();
atualizarAtividadesDia();


// MARCAR PAGAMENTO COMO RECEBIDO

async function marcarPagamentoRecebido(indice) {

    const agendamento = agendamentos[indice];

    if (!agendamento) return;

    if (confirm("Confirmar que este pagamento foi recebido?")) {

        const hoje = new Date();

        const dataRecebimento =
            hoje.getFullYear() + "-" +
            String(hoje.getMonth() + 1).padStart(2, "0") + "-" +
            String(hoje.getDate()).padStart(2, "0");

        if (agendamento.id_supabase) {

            const { error } = await window.supabaseClient
                .from("agendamentos")
                .update({
                    pagamento: "Recebido",
                    data_pagamento: dataRecebimento
                })
                .eq("id", agendamento.id_supabase);

            if (error) {
                console.error("Erro ao atualizar pagamento:", error);
                alert("Erro ao salvar o pagamento na nuvem.");
                return;
            }
        }

        agendamento.pagamento = "Recebido";
        agendamento.dataRecebimento = dataRecebimento;

        localStorage.setItem(
            "matiazzi-agendamentos",
            JSON.stringify(agendamentos)
        );

        mostrarAgendamentos();
        mostrarCobrancas();
        atualizarFinanceiro();

        alert("Pagamento marcado como recebido!");
    }
}

// LISTA DE COBRANÇAS PENDENTES

function excluirCobranca(indice) {
    const confirmar = confirm(
        "Deseja realmente excluir esta cobrança? O agendamento também será removido do sistema."
    );

    if (!confirmar) return;

    agendamentos.splice(indice, 1);

    localStorage.setItem(
        "matiazzi-agendamentos",
        JSON.stringify(agendamentos)
    );

    mostrarCobrancas();
    mostrarAgendamentos();
    mostrarProximosAgendamentos();
    atualizarAtividadesDia();
    mostrarHistorico();
    mostrarManutencoesProximas();
    atualizarFinanceiro();
    atualizarRankingClientes();
}

function mostrarCobrancas() {

    const lista = document.getElementById("lista-cobrancas");

    const filtro = document.getElementById("filtro-status-cobranca").value;

    const cobrancas = agendamentos
        .filter(agendamento => agendamento.status !== "Cancelado")
        .filter(agendamento => {
            if (filtro === "Pendente") {
                return agendamento.pagamento !== "Recebido";
            }

            if (filtro === "Recebido") {
                return agendamento.pagamento === "Recebido";
            }

            return true;
        })
        .sort((a, b) =>
            new Date(`${a.data}T${a.horario}`) -
            new Date(`${b.data}T${b.horario}`)
        );

    lista.innerHTML = "";

    if (cobrancas.length === 0) {
        lista.innerHTML = "<p>Não existem cobranças para este filtro.</p>";
        return;
    }

    cobrancas.forEach(agendamento => {

        const indice = agendamentos.indexOf(agendamento);

        const pagamentoRecebido = agendamento.pagamento === "Recebido";

        lista.innerHTML += `
            <div class="card" style="margin-top: 15px;">

                <h3>${agendamento.cliente}</h3>

                <p>Serviço: ${agendamento.servico}</p>

                <p>Data: ${new Date(agendamento.data + "T12:00:00").toLocaleDateString("pt-BR")}</p>

                <p>Horário: ${agendamento.horario}</p>

                <p>Valor: R$ ${Number(agendamento.valor).toFixed(2).replace(".", ",")}</p>

                <p>
                    Situação do pagamento:
                    <strong>${pagamentoRecebido ? "Recebido" : "Pendente"}</strong>
                </p>

                ${!pagamentoRecebido ? `
    <button class="botao-recebido" onclick="marcarPagamentoRecebido(${indice})">
        Marcar como Recebido
    </button>

    ${agendamento.formaPagamento === "Pix" ? `
        <button type="button" onclick="gerarPixCobranca(${indice})">
            Gerar Pix / Mostrar QR Code
        </button>

        <button
    type="button"
    onclick="enviarCobrancaWhatsApp(${indice})"
    style="
        background: #25D366;
        color: white;
        border: none;
        padding: 12px 18px;
        border-radius: 8px;
        font-weight: 600;
        cursor: pointer;
        margin-top: 10px;
    "
>
    Enviar cobrança pelo WhatsApp
</button>

        <div id="pix-cobranca-${indice}" style="margin-top: 15px;"></div>
    ` : ""}
` : ""}

${pagamentoRecebido ? `
    <button type="button" onclick="gerarComprovante(${indice})">
        Gerar Comprovante
    </button>
` : ""}

<button class="btn-excluir-cobranca" onclick="excluirCobranca(${indice})">
    🗑 Excluir
</button>

            </div>
        `;
    });
}


// CARREGAR CLIENTES NO FORMULÁRIO DE ORÇAMENTOS

function carregarClientesOrcamento() {

    const campoCliente = document.getElementById("cliente-orcamento");

    const clientes = JSON.parse(localStorage.getItem("matiazzi-clientes")) || [];

    campoCliente.innerHTML = '<option value="">Selecione um cliente</option>';

    clientes.forEach(cliente => {

        campoCliente.innerHTML += `
            <option value="${cliente.nome}">
                ${cliente.nome}
            </option>
        `;

    });

}

// LISTA DE ORÇAMENTOS



// SALVAR NOVO ORÇAMENTO

document.getElementById("form-orcamento").addEventListener("submit", async function(event) {

    event.preventDefault();

    const cliente = document.getElementById("cliente-orcamento").value;
    const servico = document.getElementById("servico-orcamento").value;
    const valor = document.getElementById("valor-orcamento").value;
    const status = document.getElementById("status-orcamento").value;

    const novoOrcamento = {
        cliente: cliente,
        servico: servico,
        valor: Number(valor),
        status: status
    };

    const { data: sessaoData, error: erroSessao } =
    await window.supabaseClient.auth.getSession();

if (erroSessao || !sessaoData.session) {
    alert("Sua sessão expirou. Faça login novamente.");
    return;
}

const clienteEncontrado = clientes.find(c =>
    c.nome.toLowerCase() === cliente.toLowerCase()
);

const { data, error } = await window.supabaseClient
    .from("orcamentos")
    .insert({
        usuario_id: sessaoData.session.user.id,
        cliente_id: clienteEncontrado?.id_supabase || null,
        cliente_nome: cliente,
        servico: servico,
        valor: Number(valor),
        status: status
    })
    .select()
    .single();

if (error) {
    console.error("Erro ao salvar orçamento no Supabase:", error);
    alert("Não foi possível salvar o orçamento na nuvem.");
    return;
}

novoOrcamento.id_supabase = data.id;

orcamentos.push(novoOrcamento);

    localStorage.setItem("matiazzi-orcamentos", JSON.stringify(orcamentos));

mostrarOrcamentos();
atualizarTotalOrcamentosPendentes();

    this.reset();

    alert("Orçamento salvo com sucesso!");

});

// MOSTRAR ORÇAMENTOS CADASTRADOS

function mostrarOrcamentos() {

    const lista = document.getElementById("lista-orcamentos");

    lista.innerHTML = "";

    if (orcamentos.length === 0) {
        lista.innerHTML = "<p>Nenhum orçamento cadastrado.</p>";
        return;
    }

    orcamentos.forEach((orcamento, indice) => {

    if (orcamento.convertido) {
        return;
    }

        lista.innerHTML += `
            <div class="card" style="margin-top: 15px;">

                <h3>${orcamento.cliente}</h3>

                <p>Serviço: ${orcamento.servico}</p>

                <p>Valor: R$ ${Number(orcamento.valor).toFixed(2).replace(".", ",")}</p>

                <p>
    Situação:
    <select class="status-orcamento status-${orcamento.status.toLowerCase()}"
        onchange="alterarStatusOrcamento(${indice}, this.value)">
        <option value="Pendente" ${orcamento.status === "Pendente" ? "selected" : ""}>Pendente</option>
        <option value="Aprovado" ${orcamento.status === "Aprovado" ? "selected" : ""}>Aprovado</option>
        <option value="Recusado" ${orcamento.status === "Recusado" ? "selected" : ""}>Recusado</option>
    </select>
</p>

                <button class="botao-editar-orcamento" onclick="editarOrcamento(${indice})">
    Editar
</button>

${orcamento.status === "Aprovado" ? `
    <button class="botao-recebido" onclick="agendarOrcamento(${indice})">
        Agendar Serviço
    </button>
` : ""}

<button class="botao-excluir-orcamento" onclick="excluirOrcamento(${indice})">
    Excluir
</button>

            </div>
        `;

    });

}

// EXCLUIR ORÇAMENTO

async function excluirOrcamento(indice) {

    const orcamento = orcamentos[indice];

    if (!orcamento) {
        return;
    }

    if (confirm("Deseja realmente excluir este orçamento?")) {

        if (orcamento.id_supabase) {

            const { error } = await window.supabaseClient
                .from("orcamentos")
                .delete()
                .eq("id", orcamento.id_supabase);

            if (error) {
                console.error("Erro ao excluir orçamento no Supabase:", error);
                alert("Não foi possível excluir o orçamento na nuvem.");
                return;
            }
        }

        orcamentos.splice(indice, 1);

        localStorage.setItem("matiazzi-orcamentos", JSON.stringify(orcamentos));

        mostrarOrcamentos();

        atualizarTotalOrcamentosPendentes();

        alert("Orçamento excluído com sucesso!");
    }
}

function atualizarTotalOrcamentosPendentes() {

    const total = orcamentos.filter(orcamento =>
        orcamento.status === "Pendente" &&
        !orcamento.convertido
    ).length;

    document.getElementById("orcamentos-pendentes").textContent = total;
}

// EDITAR ORÇAMENTO


function editarOrcamento(indice) {

    const orcamento = orcamentos[indice];

    const fundo = document.createElement("div");

    fundo.style.position = "fixed";
    fundo.style.inset = "0";
    fundo.style.background = "rgba(0, 0, 0, 0.55)";
    fundo.style.display = "flex";
    fundo.style.alignItems = "center";
    fundo.style.justifyContent = "center";
    fundo.style.zIndex = "99999";
    fundo.style.padding = "15px";

    const janela = document.createElement("div");

    janela.style.background = "#ffffff";
    janela.style.width = "100%";
    janela.style.maxWidth = "450px";
    janela.style.padding = "30px";
    janela.style.borderRadius = "18px";
    janela.style.boxShadow = "0 15px 40px rgba(0,0,0,0.20)";
    janela.style.boxSizing = "border-box";
    janela.style.fontFamily = "Arial, sans-serif";

    janela.innerHTML = `
        <h2 style="color:#244b35; margin-top:0;">
            Editar Orçamento
        </h2>

        <p style="color:#68756b; margin-bottom:25px;">
            Atualize as informações do orçamento.
        </p>

       <label style="display:block; font-weight:bold; margin-bottom:8px;">
    Descrição do serviço
</label>

<select id="editar-servico-orcamento"
    style="width:100%; padding:12px; border:1px solid #cbd8ce;
    border-radius:8px; margin-bottom:18px; box-sizing:border-box;">

    <option value="Poda">Poda</option>
    <option value="Corte de grama">Corte de grama</option>
    <option value="Manutenção de jardins">Manutenção de jardins</option>
    <option value="Paisagismo">Paisagismo</option>
    <option value="Decoração visual">Decoração visual</option>
    <option value="Outros serviços">Outros serviços</option>

</select>

        <label style="display:block; font-weight:bold; margin-bottom:8px;">
            Valor do orçamento (R$)
        </label>

        <input type="number" id="editar-valor-orcamento"
            min="0" step="0.01"
            style="width:100%; padding:12px; border:1px solid #cbd8ce;
            border-radius:8px; margin-bottom:18px; box-sizing:border-box;">

        <label style="display:block; font-weight:bold; margin-bottom:8px;">
            Situação
        </label>

        <select id="editar-status-orcamento"
            style="width:100%; padding:12px; border:1px solid #cbd8ce;
            border-radius:8px; margin-bottom:25px; box-sizing:border-box;">

            <option value="Pendente">Pendente</option>
            <option value="Aprovado">Aprovado</option>
            <option value="Recusado">Recusado</option>

        </select>

        <button id="salvar-edicao-orcamento"
            style="width:100%; padding:13px; background:#198754;
            color:white; border:none; border-radius:8px;
            font-weight:bold; cursor:pointer; margin-bottom:10px;">
            Salvar alterações
        </button>

        <button id="cancelar-edicao-orcamento"
            style="width:100%; padding:12px; background:#f1f4f1;
            color:#374151; border:1px solid #d1d8d2;
            border-radius:8px; cursor:pointer;">
            Cancelar
        </button>
    `;

    fundo.appendChild(janela);
    document.body.appendChild(fundo);

    document.getElementById("editar-servico-orcamento").value =
        orcamento.servico;

    document.getElementById("editar-valor-orcamento").value =
        orcamento.valor;

    document.getElementById("editar-status-orcamento").value =
        orcamento.status;

    document.getElementById("cancelar-edicao-orcamento").onclick = function() {
        fundo.remove();
    };

    document.getElementById("salvar-edicao-orcamento").onclick = async function() {

        const novoServico = document.getElementById("editar-servico-orcamento").value.trim();

        const novoValor = document.getElementById("editar-valor-orcamento").value;

        const novoStatus = document.getElementById("editar-status-orcamento").value;

        if (
            novoServico === "" ||
            novoValor === "" ||
            !Number.isFinite(Number(novoValor)) ||
            Number(novoValor) < 0
        ) {
            alert("Verifique os dados informados.");
            return;
        }

        orcamento.servico = novoServico;
        orcamento.valor = Number(novoValor);
        orcamento.status = novoStatus;
        if (orcamento.id_supabase) {

    const { error } = await window.supabaseClient
        .from("orcamentos")
        .update({
            servico: orcamento.servico,
            valor: orcamento.valor,
            status: orcamento.status
        })
        .eq("id", orcamento.id_supabase);

    if (error) {
        console.error("Erro ao atualizar orçamento no Supabase:", error);
        alert("Erro ao atualizar orçamento na nuvem.");
        return;
    }
}

        localStorage.setItem("matiazzi-orcamentos", JSON.stringify(orcamentos));

        fundo.remove();

        mostrarOrcamentos();
        atualizarTotalOrcamentosPendentes();

        alert("Orçamento atualizado com sucesso!");
    };
}


// ALTERAR STATUS DO ORÇAMENTO

async function alterarStatusOrcamento(indice, novoStatus) {
    const orcamento = orcamentos[indice];

    if (!orcamento) {
        return;
    }

    if (orcamento.id_supabase) {
        const { error } = await window.supabaseClient
            .from("orcamentos")
            .update({ status: novoStatus })
            .eq("id", orcamento.id_supabase);

        if (error) {
            console.error("Erro ao atualizar status do orçamento no Supabase:", error);
            alert("Não foi possível atualizar o status na nuvem.");
            return;
        }
    }

    orcamento.status = novoStatus;

    localStorage.setItem("matiazzi-orcamentos", JSON.stringify(orcamentos));

    mostrarOrcamentos();
}


function agendarOrcamento(indice) {

    const orcamento = orcamentos[indice];

    const clientes = JSON.parse(localStorage.getItem("matiazzi-clientes")) || [];

    const cliente = clientes.find(c => c.nome === orcamento.cliente);

    if (!cliente) {
        alert("Não foi possível localizar o cadastro deste cliente.");
        return;
    }

    const campoData = document.createElement("input");
    campoData.type = "date";
    campoData.required = true;
    campoData.style.padding = "10px";
    campoData.style.fontSize = "16px";
    campoData.style.margin = "10px 0";
    campoData.style.width = "100%";
campoData.style.boxSizing = "border-box";
campoData.style.border = "1px solid #d1d5db";
campoData.style.borderRadius = "8px";
campoData.style.background = "#f9fafb";

    const campoHorario = document.createElement("input");
    campoHorario.type = "time";
    campoHorario.required = true;
    campoHorario.style.padding = "10px";
    campoHorario.style.fontSize = "16px";
    campoHorario.style.margin = "10px 0";
    campoHorario.style.width = "100%";
campoHorario.style.boxSizing = "border-box";
campoHorario.style.border = "1px solid #d1d5db";
campoHorario.style.borderRadius = "8px";
campoHorario.style.background = "#f9fafb";

    const formulario = document.createElement("div");

    formulario.style.position = "fixed";
    formulario.style.top = "50%";
    formulario.style.left = "50%";
    formulario.style.transform = "translate(-50%, -50%)";
    formulario.style.background = "white";
    formulario.style.padding = "25px";
    formulario.style.borderRadius = "12px";
    formulario.style.boxShadow = "0 5px 25px rgba(0,0,0,0.3)";
    formulario.style.zIndex = "9999";
    formulario.style.width = "300px";
    formulario.style.maxWidth = "90%";
formulario.style.boxSizing = "border-box";
formulario.style.fontFamily = "Arial, sans-serif";
formulario.style.border = "1px solid #e5e7eb";
formulario.style.color = "#26352b";

    formulario.innerHTML = `
    <h3 style="margin-top: 0; color: #1f5132; font-size: 21px;">
        Agendar Serviço
    </h3>

    <p style="background: #f0f7f1; padding: 10px; border-radius: 8px;">
        Cliente: <strong>${cliente.nome}</strong>
    </p>

    <label style="font-weight: bold; font-size: 14px;">
        Escolha a data:
    </label>
`;

    formulario.appendChild(campoData);

    const labelHorario = document.createElement("label");
    labelHorario.textContent = "Escolha o horário:";
    formulario.appendChild(labelHorario);
    formulario.appendChild(campoHorario);

    const botaoConfirmar = document.createElement("button");
    botaoConfirmar.textContent = "Confirmar Agendamento";
    botaoConfirmar.style.display = "block";
    botaoConfirmar.style.marginTop = "15px";
    botaoConfirmar.style.width = "100%";
botaoConfirmar.style.padding = "12px";
botaoConfirmar.style.background = "#238636";
botaoConfirmar.style.color = "white";
botaoConfirmar.style.border = "none";
botaoConfirmar.style.borderRadius = "8px";
botaoConfirmar.style.fontSize = "14px";
botaoConfirmar.style.fontWeight = "bold";
botaoConfirmar.style.cursor = "pointer";

    formulario.appendChild(botaoConfirmar);

    const botaoCancelar = document.createElement("button");
    botaoCancelar.textContent = "Cancelar";
    botaoCancelar.style.marginTop = "10px";
    botaoCancelar.style.width = "100%";
botaoCancelar.style.padding = "10px";
botaoCancelar.style.background = "#f3f4f6";
botaoCancelar.style.color = "#374151";
botaoCancelar.style.border = "1px solid #d1d5db";
botaoCancelar.style.borderRadius = "8px";
botaoCancelar.style.fontSize = "14px";
botaoCancelar.style.cursor = "pointer";

    formulario.appendChild(botaoCancelar);

    document.body.appendChild(formulario);

    botaoCancelar.onclick = function() {
        formulario.remove();
    };

    botaoConfirmar.onclick = function() {

        const data = campoData.value;
        const horario = campoHorario.value;

        if (!data || !horario) {
            alert("Selecione a data e o horário.");
            return;
        }

        const agendamento = {
            cliente: cliente.nome,
            endereco: cliente.endereco,
            servico: orcamento.servico,
            data: data,
            horario: horario,
            valor: Number(orcamento.valor),
            status: "Agendado",
            pagamento: "Pendente"
        };

        agendamentos.push(agendamento);

        localStorage.setItem("matiazzi-agendamentos", JSON.stringify(agendamentos));

        orcamento.convertido = true;

        localStorage.setItem("matiazzi-orcamentos", JSON.stringify(orcamentos));

        formulario.remove();

        mostrarAgendamentos();
        mostrarOrcamentos();
        atualizarTotalOrcamentosPendentes();
        atualizarFinanceiro();

        alert("Orçamento convertido em agendamento com sucesso!");
    };
}

document.getElementById("filtro-status-cobranca").addEventListener("change", function() {
    mostrarCobrancas();
});

function criarCampoPix(id, valor) {
    const texto = String(valor);
    return id + String(texto.length).padStart(2, "0") + texto;
}

function calcularCRC16(texto) {
    let crc = 0xFFFF;

    for (let i = 0; i < texto.length; i++) {
        crc ^= texto.charCodeAt(i) << 8;

        for (let j = 0; j < 8; j++) {
            if (crc & 0x8000) {
                crc = (crc << 1) ^ 0x1021;
            } else {
                crc <<= 1;
            }

            crc &= 0xFFFF;
        }
    }

    return crc.toString(16).toUpperCase().padStart(4, "0");
}

function montarCodigoPix(valor) {
    const chave = CHAVE_PIX_CNPJ.trim();

    if (!/^\d{14}$/.test(chave)) {
        alert("Confira a chave Pix CNPJ nas configurações do sistema.");
        return null;
    }

    const nome = NOME_RECEBEDOR_PIX;
    const cidade = CIDADE_RECEBEDOR_PIX;
    const valorFormatado = Number(valor).toFixed(2);

    const contaPix = criarCampoPix("00", "br.gov.bcb.pix") +
                     criarCampoPix("01", chave);

    const dadosAdicionais = criarCampoPix("05", "***");

    let payload =
        criarCampoPix("00", "01") +
        criarCampoPix("01", "11") +
        criarCampoPix("26", contaPix) +
        criarCampoPix("52", "0000") +
        criarCampoPix("53", "986") +
        criarCampoPix("54", valorFormatado) +
        criarCampoPix("58", "BR") +
        criarCampoPix("59", nome) +
        criarCampoPix("60", cidade) +
        criarCampoPix("62", dadosAdicionais) +
        "6304";

    payload += calcularCRC16(payload);

    return payload;
}

function gerarPixCobranca(indice) {
    const agendamento = agendamentos[indice];

    if (!agendamento) {
        alert("Agendamento não encontrado.");
        return;
    }

    if (typeof QRCode === "undefined") {
        alert("A biblioteca do QR Code não foi carregada.");
        return;
    }

    const valor = Number(agendamento.valor);

    if (!Number.isFinite(valor) || valor <= 0) {
        alert("O valor da cobrança é inválido.");
        return;
    }

    const codigoPix = montarCodigoPix(valor);

    if (!codigoPix) return;

    const destino = document.getElementById(`pix-cobranca-${indice}`);

    if (!destino) {
        alert("Área do QR Code não encontrada.");
        return;
    }

    destino.innerHTML = "";

    new QRCode(destino, {
        text: codigoPix,
        width: 200,
        height: 200
    });

    destino.insertAdjacentHTML("beforeend", `
    <div class="cartao-pix">
        <h3>Pagamento via Pix</h3>

        <p class="pix-recebedor">
            ${NOME_RECEBEDOR_PIX}
        </p>

        <p class="pix-valor">
            R$ ${valor.toFixed(2).replace(".", ",")}
        </p>

        <p class="pix-cidade">
            ${CIDADE_RECEBEDOR_PIX}
        </p>

        <button type="button" onclick="copiarCodigoPix(${indice})">
            Copiar código Pix
        </button>

        <button type="button" onclick="compartilharPix(${indice})">
    Compartilhar QR Code como imagem
</button>
    </div>
`);

    window.codigosPix = window.codigosPix || {};
    window.codigosPix[indice] = codigoPix;
}

async function compartilharPix(indice) {
    const destino = document.getElementById(`pix-cobranca-${indice}`);

    if (!destino) {
        alert("Gere o QR Code antes de compartilhar.");
        return;
    }

    const canvas = destino.querySelector("canvas");

    if (!canvas) {
        alert("Gere o QR Code antes de compartilhar.");
        return;
    }

    canvas.toBlob(async function(blob) {
        if (!blob) {
            alert("Não foi possível preparar a imagem do QR Code.");
            return;
        }

        const arquivo = new File(
            [blob],
            `pix-matiazzi-${indice}.png`,
            { type: "image/png" }
        );

        if (navigator.share && navigator.canShare &&
            navigator.canShare({ files: [arquivo] })) {

            try {
                await navigator.share({
                    files: [arquivo],
                    title: "Cobrança Pix - Matiazzi",
                    text: "Segue o QR Code Pix para pagamento."
                });
            } catch (erro) {
                if (erro.name !== "AbortError") {
                    alert("Não foi possível compartilhar a imagem.");
                }
            }

        } else {
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");

            link.href = url;
            link.download = `pix-matiazzi-${indice}.png`;
            link.click();

            URL.revokeObjectURL(url);

            alert("Imagem baixada. Anexe o arquivo à conversa do WhatsApp.");
        }
    }, "image/png");
}

function copiarCodigoPix(indice) {
    const codigo = window.codigosPix?.[indice];

    if (!codigo) {
        alert("Gere o QR Code antes de copiar.");
        return;
    }

    navigator.clipboard.writeText(codigo)
        .then(() => alert("Código Pix copiado."))
        .catch(() => alert("Não foi possível copiar. Tente novamente."));
}

function enviarCobrancaWhatsApp(indice) {

    const agendamento = agendamentos[indice];

    if (!agendamento) {
        alert("Agendamento não encontrado.");
        return;
    }

    const cliente = clientes.find(c =>
        c.nome === agendamento.cliente
    );

    if (!cliente || !cliente.telefone) {
        alert("Telefone do cliente não encontrado. Confira o cadastro.");
        return;
    }

    const telefone = cliente.telefone.replace(/\D/g, "");

    const valor = Number(agendamento.valor);

    const codigoPix = montarCodigoPix(valor);

    if (!codigoPix) return;

    window.codigosPix = window.codigosPix || {};
    window.codigosPix[indice] = codigoPix;

    const valorFormatado = valor.toFixed(2).replace(".", ",");

    const dataFormatada = new Date(
        agendamento.data + "T12:00:00"
    ).toLocaleDateString("pt-BR");

    const mensagem =
    `Olá, ${agendamento.cliente}!\n\n` +
    `Segue a cobrança do serviço da Matiazzi Paisagismo e Jardinagem.\n\n` +
    `*DETALHES DA COBRANÇA*\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    `*Serviço:* ${agendamento.servico}\n` +
    `*Data:* ${dataFormatada}\n` +
    `*Valor:* R$ ${valorFormatado}\n` +
    `━━━━━━━━━━━━━━━━━━\n\n` +
    `*PAGAMENTO VIA PIX*\n\n` +
    `Copie o código completo abaixo e cole na opção Pix Copia e Cola do aplicativo do seu banco:\n\n` +
    `*${codigoPix}*\n\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    `Obrigado pela preferência!\n` +
    `*Matiazzi Paisagismo e Jardinagem*`;

    const link = "https://wa.me/55" +
        telefone +
        "?text=" +
        encodeURIComponent(mensagem);

    window.open(link, "_blank");
}

function gerarComprovante(indice) {

    const agendamento = agendamentos[indice];

    if (!agendamento || agendamento.pagamento !== "Recebido") {
        alert("Este pagamento ainda não foi recebido.");
        return;
    }

    const janela = window.open("", "_blank", "width=800,height=700");

    if (!janela) {
        alert("Permita a abertura de janelas pop-up para gerar o comprovante.");
        return;
    }

    const data = new Date(
        agendamento.data + "T12:00:00"
    ).toLocaleDateString("pt-BR");

    const valor = Number(agendamento.valor)
        .toFixed(2)
        .replace(".", ",");

    janela.document.write(`
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
            <meta charset="UTF-8">
            <title>Comprovante de Pagamento</title>

            <style>
                body {
                    font-family: Arial, sans-serif;
                    padding: 40px;
                    color: #26382d;
                }

                .comprovante {
                    max-width: 600px;
                    margin: auto;
                    border: 1px solid #d5e1d6;
                    border-radius: 12px;
                    padding: 30px;
                }

                h1 {
                    color: #315c40;
                    text-align: center;
                }

                .valor {
                    font-size: 28px;
                    font-weight: bold;
                    color: #315c40;
                    text-align: center;
                    margin: 25px 0;
                }

                p {
                    padding: 8px 0;
                    border-bottom: 1px solid #eee;
                }

                .status {
                    color: #315c40;
                    font-weight: bold;
                }

                button {
                    display: block;
                    margin: 25px auto 0;
                    padding: 12px 25px;
                    background: #315c40;
                    color: white;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                }

                @media print {
                    button {
                        display: none;
                    }
                }
            </style>
        </head>

        <body>
            <div class="comprovante">

                <h1>MATIAZZI</h1>
                <h2 style="text-align:center;">Comprovante de Pagamento</h2>

                <div class="valor">R$ ${valor}</div>

                <p><strong>Cliente:</strong> ${agendamento.cliente}</p>
                <p><strong>Serviço:</strong> ${agendamento.servico}</p>
                <p><strong>Data do atendimento:</strong> ${data}</p>
                <p><strong>Horário:</strong> ${agendamento.horario}</p>
                <p><strong>Forma de pagamento:</strong> ${agendamento.formaPagamento || "Não informada"}</p>
                <p><strong>Situação:</strong> <span class="status">Pagamento recebido</span></p>

                <button onclick="window.print()">Imprimir / Salvar em PDF</button>

            </div>
        </body>
        </html>
    `);

    janela.document.close();
}

// ATIVAR APLICATIVO PWA

if ("serviceWorker" in navigator) {
    window.addEventListener("load", function() {
        navigator.serviceWorker.register("./service-worker.js")
            .then(function() {
                console.log("Matiazzi Gestão preparado para instalação.");
                console.log("TESTE DO SCRIPT ATUALIZADO");
            })
            .catch(function(erro) {
                console.error("Erro ao ativar o aplicativo:", erro);
            });
    });
}

// LOGIN COM SUPABASE

const formLogin = document.getElementById("form-login");
const telaLogin = document.getElementById("tela-login");
const mensagemLogin = document.getElementById("mensagem-login");

const formCadastro = document.getElementById("form-cadastro");
const botaoMostrarCadastro = document.getElementById("mostrar-cadastro");
const botaoVoltarLogin = document.getElementById("voltar-login");
// CADASTRO DE NOVA CONTA

const mensagemCadastro = document.getElementById("mensagem-cadastro");

formCadastro.addEventListener("submit", async function(event) {
    event.preventDefault();

    const nome = document.getElementById("nome-cadastro").value;
    const email = document.getElementById("email-cadastro").value;
    const senha = document.getElementById("senha-cadastro").value;

    mensagemCadastro.textContent = "Criando sua conta...";

    const { data, error } = await window.supabaseClient.auth.signUp({
        email: email,
        password: senha,
        options: {
            data: {
                full_name: nome
            }
        }
    });

    if (error) {
        mensagemCadastro.textContent = "Erro ao criar conta: " + error.message;
        console.error("Erro no cadastro:", error);
        return;
    }

    if (data.session) {
        mensagemCadastro.textContent = "Conta criada com sucesso!";

        telaLogin.style.display = "none";

        await carregarClientesSupabase();
        await carregarOrcamentosSupabase();
        await carregarAgendamentosSupabase();
        await carregarDespesasSupabase();

    } else {
        mensagemCadastro.textContent =
            "Cadastro realizado! Verifique seu e-mail para confirmar a conta e depois faça login.";
    }
});

botaoMostrarCadastro.addEventListener("click", function() {
    formLogin.style.display = "none";
    mensagemLogin.textContent = "";
    botaoMostrarCadastro.style.display = "none";
    formCadastro.style.display = "block";
});

botaoVoltarLogin.addEventListener("click", function() {
    formCadastro.style.display = "none";
    formLogin.style.display = "block";
    botaoMostrarCadastro.style.display = "block";
});

// VERIFICAR SESSÃO AO ABRIR O APLICATIVO

// MOSTRAR DADOS DA MINHA CONTA

async function mostrarDadosMinhaConta() {
    const { data, error } = await window.supabaseClient.auth.getUser();

    if (error || !data.user) {
        console.error("Erro ao buscar dados do usuário:", error);
        return;
    }

    const nome = data.user.user_metadata?.full_name || "Nome não informado";
    const email = data.user.email || "E-mail não informado";
    const foto = data.user.user_metadata?.foto_perfil;

if (foto) {
    document.getElementById("foto-perfil-conta").src = foto;
}

    document.getElementById("nome-usuario-conta").textContent = nome;
    document.getElementById("novo-nome-conta").value = nome === "Nome não informado" ? "" : nome;
    document.getElementById("email-usuario-conta").textContent = email;

    document.getElementById("email-conta-secundario").textContent = email;
}

// ALTERAR NOME DA CONTA

document.getElementById("botao-salvar-nome").addEventListener("click", async function() {

    const novoNome = document.getElementById("novo-nome-conta").value.trim();
    const mensagem = document.getElementById("mensagem-nome-conta");

    if (novoNome === "") {
        mensagem.textContent = "Digite seu nome.";
        return;
    }

    const { data, error } = await window.supabaseClient.auth.updateUser({
        data: {
            full_name: novoNome
        }
    });

    if (error) {
        mensagem.textContent = "Erro ao atualizar nome.";
        console.error(error);
        return;
    }

    document.getElementById("nome-usuario-conta").textContent = novoNome;
    mensagem.textContent = "Nome atualizado com sucesso!";
});

async function verificarSessao() {
    console.log("VERIFICANDO SESSÃO...");
    const { data, error } = await window.supabaseClient.auth.getSession();

    if (error || !data.session) {
        console.log("NÃO EXISTE SESSÃO:", error);
        telaLogin.style.display = "flex";
        return;
    }

    telaLogin.style.display = "none";

    await mostrarDadosMinhaConta();
    
    await sincronizarClientesSupabase();

await carregarClientesSupabase();

await carregarOrcamentosSupabase();
await carregarAgendamentosSupabase();
await carregarDespesasSupabase();
}

verificarSessao();
console.log("CHAMADA DA VERIFICAÇÃO EXECUTADA.");

formLogin.addEventListener("submit", async function(event) {
    console.log("Evento de login iniciado.");
    event.preventDefault();

    const email = document.getElementById("email-login").value;
    const senha = document.getElementById("senha-login").value;

    mensagemLogin.textContent = "Verificando acesso...";

    const { data, error } = await window.supabaseClient.auth.signInWithPassword({
        email: email,
        password: senha
    });

    if (error) {
        mensagemLogin.textContent = "E-mail ou senha incorretos.";
        console.error("Erro no login:", error);
        return;
    }

    telaLogin.style.display = "none";
    
    await mostrarDadosMinhaConta();

    await sincronizarClientesSupabase();

await carregarClientesSupabase();

await carregarOrcamentosSupabase();
await carregarAgendamentosSupabase();
await carregarDespesasSupabase();

console.log("Iniciando carregamento das despesas após login...");
console.log("Login realizado com sucesso:", data.user.email);
});

// SINCRONIZAR CLIENTES COM O SUPABASE

async function sincronizarClientesSupabase() {

    const { data: sessaoData, error: erroSessao } =
        await window.supabaseClient.auth.getSession();

    if (erroSessao || !sessaoData.session) {
        console.error("Usuário não autenticado.");
        return;
    }

    const usuarioId = sessaoData.session.user.id;

    for (const cliente of clientes) {

        if (cliente.id_supabase) {
            continue;
        }

        const { data, error } = await window.supabaseClient
            .from("clientes")
            .insert({
                usuario_id: usuarioId,
                nome: cliente.nome,
                telefone: cliente.telefone,
                endereco: cliente.endereco,
                tipo: cliente.tipo,
                valor: cliente.valor
            })
            .select()
            .single();

        if (error) {
            console.error("Erro ao sincronizar cliente:", error);
            continue;
        }

        cliente.id_supabase = data.id;
    }

    localStorage.setItem(
        "matiazzi-clientes",
        JSON.stringify(clientes)
    );

    console.log("Sincronização de clientes concluída.");
}

// CARREGAR CLIENTES DO SUPABASE

async function carregarClientesSupabase() {

    const { data: sessaoData, error: erroSessao } =
        await window.supabaseClient.auth.getSession();

    if (erroSessao || !sessaoData.session) {
        console.error("Usuário não autenticado.");
        return;
    }

    const usuarioId = sessaoData.session.user.id;

    const { data, error } = await window.supabaseClient
        .from("clientes")
        .select("*")
        .eq("usuario_id", usuarioId)
        .order("nome", { ascending: true });

    if (error) {
        console.error("Erro ao carregar clientes:", error);
        alert("Erro ao carregar clientes da nuvem.");
        return;
    }

    clientes = data.map(registro => ({
        id_supabase: registro.id,
        nome: registro.nome,
        telefone: registro.telefone,
        endereco: registro.endereco,
        tipo: registro.tipo,
        valor: Number(registro.valor)
    }));

    localStorage.setItem("matiazzi-clientes", JSON.stringify(clientes));

    mostrarClientes();
    carregarClientesAgendamento();

    console.log("Clientes carregados do Supabase:", clientes.length);
}


// CARREGAR ORÇAMENTOS DO SUPABASE

async function carregarOrcamentosSupabase() {

    const { data: sessaoData, error: erroSessao } =
        await window.supabaseClient.auth.getSession();

    if (erroSessao || !sessaoData.session) {
        console.error("Usuário não autenticado.");
        return;
    }

    const usuarioId = sessaoData.session.user.id;

    const { data, error } = await window.supabaseClient
        .from("orcamentos")
        .select("*")
        .eq("usuario_id", usuarioId)
        .order("criado_em", { ascending: false });

    if (error) {
        console.error("Erro ao carregar orçamentos:", error);
        alert("Erro ao carregar orçamentos da nuvem.");
        return;
    }

    orcamentos = data.map(registro => ({
        id_supabase: registro.id,
        cliente: registro.cliente_nome,
        servico: registro.servico,
        valor: Number(registro.valor),
        status: registro.status,
        convertido: registro.convertido
    }));

    localStorage.setItem("matiazzi-orcamentos", JSON.stringify(orcamentos));

    mostrarOrcamentos();
    atualizarTotalOrcamentosPendentes();

    console.log("Orçamentos carregados do Supabase:", orcamentos.length);
}

// CARREGAR AGENDAMENTOS DO SUPABASE

async function carregarAgendamentosSupabase() {

    const { data: sessaoData, error: erroSessao } =
        await window.supabaseClient.auth.getSession();

    if (erroSessao || !sessaoData.session) {
        console.error("Usuário não autenticado.");
        return;
    }

    const usuarioId = sessaoData.session.user.id;

    const { data, error } = await window.supabaseClient
        .from("agendamentos")
        .select("*")
        .eq("usuario_id", usuarioId)
        .order("data", { ascending: true });

    if (error) {
        console.error("Erro ao carregar agendamentos:", error);
        alert("Erro ao carregar agendamentos da nuvem.");
        return;
    }

    agendamentos = data.map(registro => {

        const clienteEncontrado = clientes.find(cliente =>
            cliente.id_supabase === registro.cliente_id
        );

        return {
            id_supabase: registro.id,
            cliente: registro.cliente_nome,
            endereco: clienteEncontrado
                ? clienteEncontrado.endereco
                : "",
            servico: registro.servico,
            data: registro.data,
            horario: registro.horario,
            valor: Number(registro.valor),
            status: registro.status,
            pagamento: registro.pagamento,
            formaPagamento: registro.forma_pagamento,
            dataRecebimento: registro.data_pagamento
        };
    });

    localStorage.setItem(
        "matiazzi-agendamentos",
        JSON.stringify(agendamentos)
    );

    mostrarAgendamentos();
    mostrarProximosAgendamentos();
    atualizarAtividadesDia();
    mostrarManutencoesProximas();
    atualizarFinanceiro();
    atualizarRankingClientes();
    mostrarCalendarioMensal();

    console.log("Agendamentos carregados do Supabase:", agendamentos.length);
}

async function carregarDespesasSupabase() {

    const { data: sessaoData, error: erroSessao } =
        await window.supabaseClient.auth.getSession();

    if (erroSessao || !sessaoData.session) {
        console.error("Usuário não autenticado.");
        return;
    }

    const usuarioId = sessaoData.session.user.id;

    const { data, error } = await window.supabaseClient
        .from("despesas")
        .select("*")
        .eq("usuario_id", usuarioId)
        .order("data", { ascending: false });

    if (error) {
        console.error("Erro ao carregar despesas:", error);
        alert("Erro ao carregar despesas da nuvem.");
        return;
    }

    despesas = data.map(registro => ({
        id_supabase: registro.id,
        categoria: registro.categoria,
        valor: Number(registro.valor),
        data: registro.data
    }));

    localStorage.setItem(
        "matiazzi-despesas",
        JSON.stringify(despesas)
    );

    mostrarDespesas();
    atualizarResumoDespesas();

    console.log("Despesas carregadas do Supabase:", despesas.length);
}

// SAIR DA CONTA

async function sairDaConta() {

    const { error } = await window.supabaseClient.auth.signOut();

    if (error) {
        console.error("Erro ao sair da conta:", error);
        alert("Não foi possível sair da conta.");
        return;
    }

    telaLogin.style.display = "flex";

    document.getElementById("email-login").value = "";
    document.getElementById("senha-login").value = "";

    mensagemLogin.textContent = "";

    console.log("Sessão encerrada com sucesso.");
}

const inputFotoPerfil = document.getElementById("input-foto-perfil");
const fotoPerfilConta = document.getElementById("foto-perfil-conta");

inputFotoPerfil.addEventListener("change", async function () {
    const arquivo = inputFotoPerfil.files[0];

    if (!arquivo) return;

    const { data: usuarioData } =
        await window.supabaseClient.auth.getUser();

    const usuario = usuarioData.user;

    if (!usuario) {
        alert("Faça login novamente.");
        return;
    }

    const extensao = arquivo.name.split(".").pop();

    const caminho = usuario.id + "/" + Date.now() + "." + extensao;

    const { error } = await window.supabaseClient
        .storage
        .from("fotos-perfil")
        .upload(caminho, arquivo);

    if (error) {
        alert("Erro ao enviar foto: " + error.message);
        return;
    }

    const { data } = window.supabaseClient
        .storage
        .from("fotos-perfil")
        .getPublicUrl(caminho);

    const { error: erroPerfil } =
        await window.supabaseClient.auth.updateUser({
            data: {
                foto_perfil: data.publicUrl
            }
        });

    if (erroPerfil) {
        alert("Erro ao salvar perfil: " + erroPerfil.message);
        return;
    }

    fotoPerfilConta.src = data.publicUrl;

    alert("Foto de perfil salva com sucesso!");
});




// EXCLUIR CONTA PERMANENTEMENTE

const botaoExcluirConta = document.getElementById("botao-excluir-conta");

if (botaoExcluirConta) {

    botaoExcluirConta.addEventListener("click", async () => {

        const confirmacao = prompt(
            "Para iniciar, digite EXCLUIR:"
        );

        if (confirmacao !== "EXCLUIR") {
            alert("Operação cancelada.");
            return;
        }

        const confirmacaoFinal = prompt(
            "Esta ação é permanente.\n\n" +
            "Digite EXCLUIR DEFINITIVAMENTE para confirmar:"
        );

        if (confirmacaoFinal !== "EXCLUIR DEFINITIVAMENTE") {
            alert("Operação cancelada.");
            return;
        }

        botaoExcluirConta.disabled = true;
        botaoExcluirConta.textContent = "Processando...";

        try {

            const { data, error } =
                await window.supabaseClient.functions.invoke(
                    "excluir-conta",
                    {
                        body: {
                            confirmation: "EXCLUIR"
                        }
                    }
                );

            if (error) {
                let mensagem = error.message;

                try {
                    const detalhe = await error.context?.json();
                    mensagem = detalhe?.error || mensagem;
                } catch (_) {}

                throw new Error(mensagem);
            }

            if (!data || !data.success) {
                throw new Error(
                    data?.error || "Não foi possível excluir a conta."
                );
            }

            await window.supabaseClient.auth.signOut();

            localStorage.removeItem("matiazzi-clientes");
            localStorage.removeItem("matiazzi-agendamentos");
            localStorage.removeItem("matiazzi-orcamentos");
            localStorage.removeItem("matiazzi-despesas");

            alert("Sua conta foi excluída permanentemente.");

            window.location.reload();

        } catch (error) {

            console.error("Erro ao excluir conta:", error);

            alert("Exclusão não concluída: " + error.message);

            botaoExcluirConta.disabled = false;
            botaoExcluirConta.textContent =
                "Excluir minha conta permanentemente";

        }

    });

}
