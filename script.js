
const elementoCategorias = document.getElementById("categorias");
const elementoProdutos = document.getElementById("produtos");

const carrinho = new Map();

const dialogCarrinho = document.getElementById("carrinho");
const itensCarrinho = document.getElementById("itensCarrinho");
const quantidadeCarrinho = document.getElementById("quantidadeCarrinho");
const totalCarrinho = document.getElementById("totalCarrinho");
const valorTotal = document.getElementById("valorTotal");
const enviarPedido = document.getElementById("enviarPedido");

const dialogAdicionais = document.getElementById("dialogAdicionais");
const listaAdicionais = document.getElementById("listaAdicionais");
const totalAdicionais = document.getElementById("totalAdicionais");

let produtoPersonalizado = null;
let enviandoPedido = false;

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

function atualizarStatus() {
    const status = document.getElementById("statusLanchonete");

    status.classList.toggle("aberta", lanchoneteAberta);
    status.classList.toggle("fechada", !lanchoneteAberta);

    status.textContent = lanchoneteAberta
        ? "Aberto — Aceitando pedidos"
        : "Fechado — Pedidos indisponíveis";
}

function calcularPreco(produto, adicionais = []) {
    return Math.round(produto.preco * 100) +
        adicionais.reduce(
            (total, adicional) =>
                total + Math.round(adicional.preco * 100),
            0
        );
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
    botao.disabled = !lanchoneteAberta;

    botao.textContent = !lanchoneteAberta
        ? "Indisponível"
        : produto.adicionais?.length
            ? "Personalizar"
            : "+ Adicionar";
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

// Selecionar produto

elementoProdutos.addEventListener("click", evento => {
    const botao = evento.target.closest(".adicionar-produto");

    if (!botao || !lanchoneteAberta || enviandoPedido) return;

    const produto = produtos.find(
        item => item.id === Number(botao.dataset.id)
    );

    if (!produto) return;

    if (produto.adicionais?.length) {
        abrirAdicionais(produto);
    } else {
        adicionarAoCarrinho(produto);
    }
});

// Abrir janela de adicionais

function abrirAdicionais(produto) {
    produtoPersonalizado = produto;

    document.getElementById("tituloAdicionais").textContent =
        produto.nome;

    listaAdicionais.replaceChildren();

    produto.adicionais.forEach((adicional, indice) => {
        const opcao = document.createElement("label");
        opcao.className = "opcao-adicional";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = indice;

        const nome = document.createElement("span");
        nome.textContent = adicional.nome;

        const preco = document.createElement("span");
        preco.className = "preco-adicional";
        preco.textContent = "+ " + formatarPreco(adicional.preco);

        checkbox.addEventListener("change", atualizarTotalAdicionais);

        opcao.append(checkbox, nome, preco);
        listaAdicionais.appendChild(opcao);
    });

    atualizarTotalAdicionais();
    dialogAdicionais.showModal();
}

// Obter adicionais selecionados

function obterAdicionaisSelecionados() {
    return Array.from(
        listaAdicionais.querySelectorAll("input:checked")
    ).map(input =>
        produtoPersonalizado.adicionais[Number(input.value)]
    );
}

// Atualizar subtotal

function atualizarTotalAdicionais() {
    const adicionais = obterAdicionaisSelecionados();

    totalAdicionais.textContent = formatarPreco(
        calcularPreco(produtoPersonalizado, adicionais) / 100
    );
}

// Confirmar adicionais

document.getElementById("confirmarAdicionais")
    .addEventListener("click", () => {
        if (!produtoPersonalizado || !lanchoneteAberta || enviandoPedido) return;

        adicionarAoCarrinho(
            produtoPersonalizado,
            obterAdicionaisSelecionados()
        );

        dialogAdicionais.close();
    });

// Fechar janela

document.getElementById("fecharAdicionais")
    .addEventListener("click", () => {
        dialogAdicionais.close();
    });

// Adicionar ao carrinho

function adicionarAoCarrinho(produto, adicionais = []) {
    if (!lanchoneteAberta || enviandoPedido) return;

    const chave = JSON.stringify([
        produto.id,
        adicionais.map(a => [a.nome, a.preco])
    ]);

    if (carrinho.has(chave)) {
        carrinho.get(chave).quantidade++;
    } else {
        carrinho.set(chave, {
            produto,
            adicionais,
            quantidade: 1
        });
    }

    renderizarCarrinho();
}
// Alterar quantidade

function alterarQuantidade(chave, variacao) {
    const item = carrinho.get(chave);

    if (!item || enviandoPedido || (!lanchoneteAberta && variacao > 0)) return;

    item.quantidade += variacao;

    if (item.quantidade <= 0) {
        carrinho.delete(chave);
    } else {
        carrinho.set(chave, item);
    }

    renderizarCarrinho();
}

// Atualizar carrinho

function renderizarCarrinho() {
    itensCarrinho.replaceChildren();

    let quantidadeTotal = 0;
    let totalCentavos = 0;

    carrinho.forEach((item, chave) => {
        itensCarrinho.replaceChildren();

        let quantidade = 0;
        let totalCentavos = 0;

        carrinho.forEach((item, chave) => {
            const subtotalCentavos = calcularPreco(
                item.produto,
                item.adicionais
            ) * item.quantidade;

            quantidadeTotal += quantidade;
            totalCentavos += subtotalCentavos;

            const linha = document.createElement("div");
            item.className = "item-carrinho";

            const informacoes = document.createElement("div");
            informacoes.className = "item-carrinho-info";

            const nome = document.createElement("strong");
            nome.textContent = produto.nome;

            informacoes.appendChild(nome);

            if (item.adicionais.length) {
                const adicionais = document.createElement("p");

                adicionais.textContent = "Adicionais: " +
                    item.adicionais.map(a => a.nome).join(", ");

                informacoes.appendChild(adicionais);
            }

            const subtotal = document.createElement("p");
            subtotal.textContent = formatarPreco(subtotalCentavos / 100);

            informacoes.append(subtotal);

            // Controle de quantidade

            const controle = document.createElement("div");
            controle.className = "controle-quantidade";

            const diminuir = document.createElement("button");
            diminuir.textContent = "−";
            diminuir.disabled = enviandoPedido;
            diminuir.setAttribute("aria-label", "Diminuir quantidade");
            diminuir.onclick = () => alterarQuantidade(chave, -1);

            const contador = document.createElement("span");
            contador.textContent = item.quantidade;

            const aumentar = document.createElement("button");
            aumentar.textContent = "+";
            aumentar.disabled = !lanchoneteAberta || enviandoPedido;
            aumentar.setAttribute("aria-label", "Aumentar quantidade");
            aumentar.onclick = () => alterarQuantidade(chave, 1);

            controle.append(diminuir, contador, aumentar);
            item.append(informacoes, controle);
            itensCarrinho.appendChild(linha);
        });

        if (carrinho.size === 0) {
            itensCarrinho.textContent = "Seu carrinho está vazio.";
        }

        quantidadeCarrinho.textContent = quantidadeTotal;
        totalCarrinho.textContent = formatarPreco(totalCentavos / 100);
        valorTotal.textContent = formatarPreco(totalCentavos / 100);

        enviarPedido.disabled = quantidadeTotal === 0 || !lanchoneteAberta || enviandoPedido;
    })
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

    if (!carrinho.size || lanchoneteAberta || enviandoPedido) return;

    enviandoPedido = true;
    renderizarCarrinho();

    try {
        const resposta = await fetch("data/produtos.json", {
            cache: "no-store"
        });

        if (!resposta.ok) throw new Error("Falha na consulta");

        const dados = await resposta.json();

        lanchoneteAberta = dados.aberto === true;

        atualizarStatus();

        if (!lanchoneteAberta) {
            renderizarProdutos();
            alert("A lanchonete está fechada.");
            return;
        }


        let mensagem = "Olá! Gostaria de fazer um pedido.\n\n";
        mensagem += "*MEU PEDIDO*\n\n";

        let totalCentavos = 0;

        carrinho.forEach(item => {
            const subtotal = calcularPreco(
                item.produto,
                item.adicionais
            ) * item.quantidade;



            totalCentavos += subtotal;

            mensagem += `${item.quantidade}x ${item.produto.nome}`;
            mensagem += ` - ${formatarPreco(subtotalCentavos / 100)}\n`;

            item.adicionais.forEach(adicional => {
                mensagem += `  + ${adicional.nome}`;
                mensagem += ` (${formatarPreco(adicional.preco)}/un.)\n`;
            });

            mensagem += "\n";
        });

        mensagem += `\n*Total: ${formatarPreco(totalCentavos / 100)}*`;

        const url = `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(mensagem)}`;

        window.location.href = url;

    } catch (erro) {
        console.error(erro);
        alert("Não foi possível verificar o funcionamento. Tente novamente.");
    } finally {
        enviandoPedido = false;
        renderizarCarrinho();
    }
});
