
const elementoCategorias = document.getElementById("categorias");
const elementoProdutos = document.getElementById("produtos");

const carrinho = new Map();

const dialogCarrinho = document.getElementById("carrinho");
const itensCarrinho = document.getElementById("itensCarrinho");
const quantidadeCarrinho = document.getElementById("quantidadeCarrinho");
const totalCarrinho = document.getElementById("totalCarrinho");
const valorTotal = document.getElementById("valorTotal");
const enviarPedido = document.getElementById("enviarPedido");

let categorias = [];
let produtos = [];
let categoriaSelecionada = "todos";


const numeroWhatsApp = "5591984416362";

// Formatação monetária

function formatarPreco(valor) {
    return valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

// Carregar catálogo

async function carregarCatalogo() {
    try {
        const resposta = await fetch("data/produtos.json", {
            cache: "no-cache"
        });

        if (!resposta.ok) {
            throw new Error("Erro ao carregar o catálogo");
        }

        const dados = await resposta.json();

        categorias = dados.categorias;
        produtos = dados.produtos.filter(
            produto => produto.disponivel
        );

        renderizarCategorias();
        renderizarProdutos();

    } catch (erro) {
        console.error(erro);
        elementoProdutos.textContent =
            "Não foi possível carregar o cardápio.";
    }
}

// Categorias

function renderizarCategorias() {
    elementoCategorias.replaceChildren();

    const listaCategorias = [
        {
            id: "todos",
            nome: "Todos",
            icone: "▦"
        },
        ...categorias
    ];

    listaCategorias.forEach(categoria => {
        const botao = document.createElement("button");

        botao.className = "categoria";
        botao.type = "button";

        if (categoria.id === categoriaSelecionada) {
            botao.classList.add("ativa");
        }

        const icone = document.createElement("span");
        icone.className = "categoria-icone";
        icone.textContent = categoria.icone;

        const nome = document.createElement("span");
        nome.textContent = categoria.nome;

        botao.append(icone, nome);

        botao.addEventListener("click", () => {
            categoriaSelecionada = categoria.id;

            renderizarCategorias();
            renderizarProdutos();
        });

        elementoCategorias.appendChild(botao);
    });
}

// Produtos por categoria

function renderizarProdutos() {
    elementoProdutos.replaceChildren();

    const categoriasFiltradas =
        categoriaSelecionada === "todos"
            ? categorias
            : categorias.filter(
                categoria => categoria.id === categoriaSelecionada
            );

    categoriasFiltradas.forEach(categoria => {
        const produtosCategoria = produtos.filter(
            produto => produto.categoria === categoria.id
        );

        if (produtosCategoria.length === 0) return;

        const secao = document.createElement("section");
        secao.className = "secao-categoria";

        const titulo = document.createElement("h2");
        titulo.className = "titulo-categoria";
        titulo.textContent = categoria.nome;

        const grade = document.createElement("div");
        grade.className = "grade-produtos";

        produtosCategoria.forEach(produto => {
            grade.appendChild(criarCardProduto(produto));
        });

        secao.append(titulo, grade);
        elementoProdutos.appendChild(secao);
    });

    if (!elementoProdutos.childElementCount) {
        elementoProdutos.textContent = "Nenhum produto disponível.";
    }
}

// Card individual

function criarCardProduto(produto) {
    const card = document.createElement("article");
    card.className = "produto";

    const imagem = document.createElement("img");
    imagem.src = produto.imagem;
    imagem.alt = produto.nome;
    imagem.loading = "lazy";

    const nome = document.createElement("h3");
    nome.textContent = produto.nome;

    const descricao = document.createElement("p");
    descricao.textContent = produto.descricao;

    const preco = document.createElement("span");
    preco.className = "produto-preco";
    preco.textContent = formatarPreco(produto.preco);

    const botao = document.createElement("button");
    botao.className = "adicionar-produto";
    botao.type = "button";
    botao.textContent = "+ Adicionar";
    botao.dataset.id = produto.id;

    card.append(imagem, nome, descricao, preco, botao);

    return card;
}

// Inicialização

carregarCatalogo();

// Adicionar produto

elementoProdutos.addEventListener("click", evento => {
    const botao = evento.target.closest(".adicionar-produto");

    if (!botao) return;

    alterarQuantidade(Number(botao.dataset.id), 1);
});

// Alterar quantidade

function alterarQuantidade(id, variacao) {
    const produto = produtos.find(item => item.id === id);

    if (!produto) return;

    const quantidade = (carrinho.get(id) || 0) + variacao;

    if (quantidade <= 0) {
        carrinho.delete(id);
    } else {
        carrinho.set(id, quantidade);
    }

    renderizarCarrinho();
}

// Atualizar carrinho

function renderizarCarrinho() {
    itensCarrinho.replaceChildren();

    let quantidadeTotal = 0;
    let totalCentavos = 0;

    carrinho.forEach((quantidade, id) => {
        const produto = produtos.find(item => item.id === id);

        if (!produto) return;

        const subtotalCentavos =
            Math.round(produto.preco * 100) * quantidade;

        quantidadeTotal += quantidade;
        totalCentavos += subtotalCentavos;

        const item = document.createElement("div");
        item.className = "item-carrinho";

        const informacoes = document.createElement("div");
        informacoes.className = "item-carrinho-info";

        const nome = document.createElement("strong");
        nome.textContent = produto.nome;

        const subtotal = document.createElement("p");
        subtotal.textContent = formatarPreco(subtotalCentavos / 100);

        informacoes.append(nome, subtotal);

        // Controle de quantidade

        const controle = document.createElement("div");
        controle.className = "controle-quantidade";

        const diminuir = document.createElement("button");
        diminuir.textContent = "−";
        diminuir.setAttribute("aria-label", "Diminuir quantidade");
        diminuir.onclick = () => alterarQuantidade(id, -1);

        const contador = document.createElement("span");
        contador.textContent = quantidade;

        const aumentar = document.createElement("button");
        aumentar.textContent = "+";
        aumentar.setAttribute("aria-label", "Aumentar quantidade");
        aumentar.onclick = () => alterarQuantidade(id, 1);

        controle.append(diminuir, contador, aumentar);
        item.append(informacoes, controle);
        itensCarrinho.appendChild(item);
    });

    if (carrinho.size === 0) {
        itensCarrinho.textContent = "Seu carrinho está vazio.";
    }

    quantidadeCarrinho.textContent = quantidadeTotal;
    totalCarrinho.textContent = formatarPreco(totalCentavos / 100);
    valorTotal.textContent = formatarPreco(totalCentavos / 100);

    enviarPedido.disabled = quantidadeTotal === 0;
}

// Abrir carrinho

document.getElementById("abrirCarrinho")
    .addEventListener("click", () => {
        renderizarCarrinho();
        dialogCarrinho.showModal();
    });

// Fechar carrinho

document.getElementById("fecharCarrinho")
    .addEventListener("click", () => {
        dialogCarrinho.close();
    });

renderizarCarrinho();

// Enviar pedido

enviarPedido.addEventListener("click", () => {

    if (carrinho.size === 0) return;

    let mensagem = "Olá! Gostaria de fazer um pedido.\n\n";
    mensagem += "*MEU PEDIDO*\n\n";

    let totalCentavos = 0;

    carrinho.forEach((quantidade, id) => {
        const produto = produtos.find(item => item.id === id);

        if (!produto) return;

        const subtotalCentavos =
            Math.round(produto.preco * 100) * quantidade;

        totalCentavos += subtotalCentavos;

        mensagem += `${quantidade}x ${produto.nome}`;
        mensagem += ` - ${formatarPreco(subtotalCentavos / 100)}\n`;
    });

    mensagem += `\n*Total: ${formatarPreco(totalCentavos / 100)}*`;

    const url = `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(mensagem)}`;

    window.open(url, "_blank", "noopener,noreferrer");
});
